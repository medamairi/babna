-- Babna schema v1 (spec v3, section 10). Row-level security on every table.
-- Multilingual text is jsonb {"fr": "...", "ar": "..."}. Money is integer minor units
-- (millimes for TND, cents for EUR).

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ---------------------------------------------------------------------------
-- Profiles
-- ---------------------------------------------------------------------------
create type public.user_role as enum ('host', 'admin', 'partner');

create table public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  phone text,
  locale text not null default 'fr' check (locale in ('fr', 'ar', 'en')),
  role public.user_role not null default 'host',
  invoicing jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where user_id = auth.uid() and role = 'admin');
$$;

-- New auth user -> profile row.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (user_id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'));
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Catalogue
-- ---------------------------------------------------------------------------
create table public.event_types (
  key text primary key,
  name jsonb not null,
  sections text[] not null default '{}',
  active boolean not null default true,
  sort int not null default 0
);

create table public.themes (
  key text primary key,
  name jsonb not null,
  sort int not null default 0
);

create table public.templates (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  slug text not null unique,
  name jsonb not null,
  theme_key text not null references public.themes (key),
  manifest jsonb not null default '{}'::jsonb,
  event_type_keys text[] not null default '{}',
  has_3d boolean not null default false,
  is_launch boolean not null default false,
  status text not null default 'draft' check (status in ('draft', 'published', 'hidden')),
  sort int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.favourites (
  user_id uuid not null references auth.users (id) on delete cascade,
  template_id uuid not null references public.templates (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, template_id)
);

-- ---------------------------------------------------------------------------
-- Plans, add-ons, promo codes
-- ---------------------------------------------------------------------------
create table public.plans (
  key text primary key,
  name jsonb not null,
  prices jsonb not null, -- {"TND": 59000, "EUR": 2900}
  limits jsonb not null default '{}'::jsonb,
  active boolean not null default true,
  sort int not null default 0
);

create table public.addons (
  key text primary key,
  name jsonb not null,
  prices jsonb not null,
  active boolean not null default true
);

create table public.promo_codes (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  kind text not null check (kind in ('percent', 'amount', 'plan_upgrade')),
  value int not null,
  valid_from timestamptz,
  valid_to timestamptz,
  max_uses int,
  used_count int not null default 0,
  partner_id uuid,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Invitations
-- ---------------------------------------------------------------------------
create type public.invitation_status as enum ('draft', 'awaiting_payment', 'live', 'archived');

create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  event_type_key text not null references public.event_types (key),
  template_id uuid not null references public.templates (id),
  palette_index smallint not null default 0 check (palette_index between 0 and 2),
  slug text not null unique check (slug ~ '^[a-z0-9](?:[a-z0-9-]{1,46}[a-z0-9])$'),
  status public.invitation_status not null default 'draft',
  plan_key text references public.plans (key),
  content_draft jsonb not null default '{}'::jsonb,
  published_version int not null default 0,
  languages text[] not null default '{fr,ar}',
  pin_hash text,
  draft_token text not null default encode(gen_random_bytes(16), 'hex') unique,
  draft_expires_at timestamptz not null default now() + interval '30 days',
  host_whatsapp text,
  event_end_at timestamptz,
  live_until timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index invitations_owner_idx on public.invitations (owner_id);

create table public.invitation_versions (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations (id) on delete cascade,
  version int not null,
  content jsonb not null,
  theme jsonb not null default '{}'::jsonb,
  change_summary jsonb not null default '[]'::jsonb,
  published_at timestamptz not null default now(),
  published_by uuid references auth.users (id),
  unique (invitation_id, version)
);

create table public.ceremonies (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations (id) on delete cascade,
  kind text not null,
  title jsonb not null,
  starts_at timestamptz not null,
  ends_at timestamptz,
  timezone text not null default 'Africa/Tunis',
  venue_name text not null,
  address text,
  lat double precision,
  lng double precision,
  dress_code jsonb,
  notes jsonb,
  sort int not null default 0
);
create index ceremonies_invitation_idx on public.ceremonies (invitation_id);

create table public.media_assets (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid references public.invitations (id) on delete cascade,
  owner_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('photo', 'audio', 'audio_link', 'og_image', 'card_pdf', 'card_png', 'payment_proof')),
  storage_key text,
  url text,
  mime text,
  size_bytes int,
  width int,
  height int,
  duration_s int,
  status text not null default 'ready',
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Guests: RSVP and Mabrouk (personal links and check-in come in V2)
-- ---------------------------------------------------------------------------
create table public.rsvps (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations (id) on delete cascade,
  guest_id uuid,
  name text not null check (char_length(name) between 1 and 120),
  status text not null check (status in ('yes', 'no', 'maybe')),
  seats smallint not null default 1 check (seats between 0 and 50),
  ceremony_ids uuid[] not null default '{}',
  message text check (char_length(message) <= 1000),
  ip_hash text,
  created_at timestamptz not null default now()
);
create index rsvps_invitation_idx on public.rsvps (invitation_id);

create table public.mabrouk_messages (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations (id) on delete cascade,
  guest_name text,
  message text not null check (char_length(message) <= 1000),
  consent_public boolean not null default false,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Orders and payments (manual at launch)
-- ---------------------------------------------------------------------------
create type public.order_status as enum ('pending', 'awaiting_confirmation', 'paid', 'rejected', 'cancelled', 'refunded');

create sequence public.order_reference_seq start 1001;

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique default ('BAB-' || nextval('public.order_reference_seq')),
  user_id uuid not null references auth.users (id),
  invitation_id uuid not null references public.invitations (id),
  plan_key text not null references public.plans (key),
  addon_keys text[] not null default '{}',
  amount int not null check (amount >= 0),
  currency text not null default 'TND' check (currency in ('TND', 'EUR')),
  status public.order_status not null default 'pending',
  promo_code_id uuid references public.promo_codes (id),
  proof_uploaded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  provider text not null default 'manual',
  method text check (method in ('flouci', 'd17', 'transfer', 'card')),
  provider_ref text,
  amount int not null,
  currency text not null default 'TND',
  proof_asset_id uuid references public.media_assets (id),
  status text not null default 'pending' check (status in ('pending', 'verified', 'rejected', 'refunded')),
  verified_at timestamptz,
  verified_by uuid references auth.users (id),
  raw_payload jsonb,
  created_at timestamptz not null default now()
);

create table public.audit_log (
  id bigint generated always as identity primary key,
  actor_id uuid,
  action text not null,
  entity text not null,
  entity_id text,
  data jsonb,
  at timestamptz not null default now()
);

-- updated_at triggers
create trigger profiles_updated before update on public.profiles for each row execute function public.set_updated_at();
create trigger templates_updated before update on public.templates for each row execute function public.set_updated_at();
create trigger invitations_updated before update on public.invitations for each row execute function public.set_updated_at();
create trigger orders_updated before update on public.orders for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Row-level security
-- Guests never query tables directly: the renderer, RSVP and Mabrouk go through server
-- routes using the service role, after Turnstile and rate limits.
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.event_types enable row level security;
alter table public.themes enable row level security;
alter table public.templates enable row level security;
alter table public.favourites enable row level security;
alter table public.plans enable row level security;
alter table public.addons enable row level security;
alter table public.promo_codes enable row level security;
alter table public.invitations enable row level security;
alter table public.invitation_versions enable row level security;
alter table public.ceremonies enable row level security;
alter table public.media_assets enable row level security;
alter table public.rsvps enable row level security;
alter table public.mabrouk_messages enable row level security;
alter table public.orders enable row level security;
alter table public.payments enable row level security;
alter table public.audit_log enable row level security;

-- Profiles: own row; admins read all. Role cannot be self-promoted.
create policy profiles_select on public.profiles for select using (user_id = auth.uid() or public.is_admin());
create policy profiles_update on public.profiles for update using (user_id = auth.uid())
  with check (user_id = auth.uid() and role = (select p.role from public.profiles p where p.user_id = auth.uid()));
create policy profiles_admin on public.profiles for all using (public.is_admin()) with check (public.is_admin());

-- Public catalogue data: readable by everyone; written by admins.
create policy event_types_read on public.event_types for select using (active or public.is_admin());
create policy event_types_admin on public.event_types for all using (public.is_admin()) with check (public.is_admin());
create policy themes_read on public.themes for select using (true);
create policy themes_admin on public.themes for all using (public.is_admin()) with check (public.is_admin());
create policy templates_read on public.templates for select using (status = 'published' or public.is_admin());
create policy templates_admin on public.templates for all using (public.is_admin()) with check (public.is_admin());
create policy plans_read on public.plans for select using (active or public.is_admin());
create policy plans_admin on public.plans for all using (public.is_admin()) with check (public.is_admin());
create policy addons_read on public.addons for select using (active or public.is_admin());
create policy addons_admin on public.addons for all using (public.is_admin()) with check (public.is_admin());
create policy promo_admin on public.promo_codes for all using (public.is_admin()) with check (public.is_admin());

-- Favourites: own rows.
create policy favourites_own on public.favourites for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Invitations: owner reads and writes; status, version and plan change only server-side
-- (service role) after payment or publish, so hosts cannot self-publish.
create policy invitations_select on public.invitations for select using (owner_id = auth.uid() or public.is_admin());
create policy invitations_insert on public.invitations for insert
  with check (owner_id = auth.uid() and status = 'draft' and published_version = 0);
create policy invitations_update on public.invitations for update using (owner_id = auth.uid())
  with check (owner_id = auth.uid());
create policy invitations_delete on public.invitations for delete using (owner_id = auth.uid() and status in ('draft', 'archived'));
create policy invitations_admin on public.invitations for all using (public.is_admin()) with check (public.is_admin());

create or replace function public.guard_invitation_update() returns trigger
language plpgsql as $$
begin
  if auth.role() = 'authenticated' and not public.is_admin() then
    if new.status is distinct from old.status
       or new.published_version is distinct from old.published_version
       or new.plan_key is distinct from old.plan_key
       or new.owner_id is distinct from old.owner_id
       or new.draft_token is distinct from old.draft_token then
      raise exception 'protected invitation fields can only change server-side';
    end if;
  end if;
  return new;
end $$;
create trigger invitations_guard before update on public.invitations for each row execute function public.guard_invitation_update();

-- Child rows of an invitation: owner access.
create or replace function public.owns_invitation(inv uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.invitations where id = inv and owner_id = auth.uid());
$$;

create policy versions_select on public.invitation_versions for select using (public.owns_invitation(invitation_id) or public.is_admin());
create policy ceremonies_own on public.ceremonies for all using (public.owns_invitation(invitation_id)) with check (public.owns_invitation(invitation_id));
create policy ceremonies_admin on public.ceremonies for all using (public.is_admin()) with check (public.is_admin());
create policy media_own on public.media_assets for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy media_admin on public.media_assets for select using (public.is_admin());
create policy rsvps_owner_read on public.rsvps for select using (public.owns_invitation(invitation_id) or public.is_admin());
create policy rsvps_owner_delete on public.rsvps for delete using (public.owns_invitation(invitation_id));
create policy mabrouk_owner_read on public.mabrouk_messages for select using (public.owns_invitation(invitation_id) or public.is_admin());

-- Orders: host sees own; creation and status changes happen server-side; admins manage.
create policy orders_select on public.orders for select using (user_id = auth.uid() or public.is_admin());
create policy orders_admin on public.orders for all using (public.is_admin()) with check (public.is_admin());
create policy payments_select on public.payments for select
  using (public.is_admin() or exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid()));
create policy payments_admin on public.payments for all using (public.is_admin()) with check (public.is_admin());
create policy audit_admin on public.audit_log for select using (public.is_admin());
