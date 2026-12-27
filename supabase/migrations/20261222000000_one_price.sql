-- One price for every template (59 TND) and paid options (Mohamed, 2026-12-22).
-- The Essentiel / Premium / Prestige plans and the launch offer stop; the remaining plan row keeps
-- the key 'essentiel' and includes everything. Options live in `addons`: an order lists them in
-- orders.addon_keys, and admin_confirm_order adds them to invitations.addon_keys once paid.
-- First option: the chosen link babna.tn/<names>. Safe to run twice.

-- ---------------------------------------------------------------------------
-- Prices
-- ---------------------------------------------------------------------------
insert into public.plans (key, name, prices, limits, sort) values
  ('essentiel', '{"fr":"Invitation Babna","ar":"دعوة بابنا"}', '{"TND":59000}', '{"ceremonies":10,"guests":null}', 1)
on conflict (key) do update set name = excluded.name, prices = excluded.prices, limits = excluded.limits, active = true;
-- Old plans stay as rows because past orders point to them; invitations on them get the same content.
update public.plans set active = false, limits = '{"ceremonies":10,"guests":null}' where key in ('premium', 'prestige');
update public.app_settings set value = jsonb_set(value, '{active}', 'false') where key = 'launch_offer';

insert into public.addons (key, name, prices, active) values
  ('custom_link', '{"fr":"Lien choisi","ar":"رابط من اختيارك"}', '{"TND":10000}', true),
  -- Hidden until the video itself is ready.
  ('opening_video', '{"fr":"Vidéo de l''ouverture","ar":"فيديو الافتتاح"}', '{"TND":15000}', false)
on conflict (key) do nothing;
-- Never built: they must not be orderable.
update public.addons set active = false where key like 'personal_links_%' or key = 'door_qr';

-- ---------------------------------------------------------------------------
-- Paid options of an invitation, link asked for in an order, former links
-- ---------------------------------------------------------------------------
alter table public.invitations add column if not exists addon_keys text[] not null default '{}';
alter table public.orders add column if not exists requested_slug text;
alter table public.orders drop constraint if exists orders_requested_slug_format;
alter table public.orders add constraint orders_requested_slug_format
  check (requested_slug ~ '^[a-z0-9](?:[a-z0-9-]{1,46}[a-z0-9])$');

-- When a live invitation changes link, the one already sent to guests keeps working.
create table if not exists public.slug_aliases (
  slug text primary key,
  invitation_id uuid not null references public.invitations (id) on delete cascade,
  created_at timestamptz not null default now()
);
-- No policy: only the server (service role) and the functions below read it.
alter table public.slug_aliases enable row level security;

-- Hosts cannot give themselves a link or an option through the API.
drop policy if exists invitations_insert on public.invitations;
create policy invitations_insert on public.invitations for insert
  with check (owner_id = auth.uid() and status = 'draft' and published_version = 0
              and plan_key is null and addon_keys = '{}');

create or replace function public.guard_invitation_update() returns trigger
language plpgsql as $$
begin
  if auth.role() = 'authenticated' and not public.is_admin()
     and coalesce(current_setting('babna.trusted', true), '') <> 'on' then
    if new.status is distinct from old.status
       or new.published_version is distinct from old.published_version
       or new.plan_key is distinct from old.plan_key
       or new.addon_keys is distinct from old.addon_keys
       or new.slug is distinct from old.slug
       or new.owner_id is distinct from old.owner_id
       or new.draft_token is distinct from old.draft_token then
      raise exception 'protected invitation fields can only change server-side';
    end if;
  end if;
  return new;
end $$;

-- ---------------------------------------------------------------------------
-- Is a chosen link free for this invitation? An open order holds its link: as long as the payment is
-- being checked, or 7 days when nothing has been paid yet.
-- ---------------------------------------------------------------------------
create or replace function public.slug_is_free(p_slug text, p_invitation uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select not exists (select 1 from public.invitations where slug = p_slug and id <> p_invitation)
     and not exists (select 1 from public.slug_aliases where slug = p_slug and invitation_id <> p_invitation)
     and not exists (
       select 1 from public.orders
       where requested_slug = p_slug and invitation_id <> p_invitation
         and (status = 'awaiting_confirmation'
              or (status in ('pending', 'rejected') and updated_at > now() - interval '7 days')));
$$;

-- ---------------------------------------------------------------------------
-- Host: create an order (price computed here, never sent by the browser).
-- First order: the invitation plus the chosen options. Live invitation: options only.
-- ---------------------------------------------------------------------------
drop function if exists public.create_order(uuid, text, text);
create or replace function public.create_order(
  p_invitation uuid, p_plan text, p_promo text default null, p_addons text[] default '{}', p_slug text default null)
returns public.orders
language plpgsql security definer set search_path = public as $$
declare
  inv public.invitations;
  pl public.plans;
  promo public.promo_codes;
  v_addons text[];
  v_found int;
  v_slug text;
  v_kind text := 'purchase';
  v_plan text;
  v_price int := 0;
  v_options int;
  v_discount int := 0;
  o public.orders;
begin
  if auth.uid() is null then raise exception 'unauthenticated'; end if;

  select * into inv from public.invitations where id = p_invitation and owner_id = auth.uid() for update;
  if not found then raise exception 'not_found'; end if;
  if inv.status = 'archived' then raise exception 'archived'; end if;
  if exists (select 1 from public.orders where invitation_id = inv.id and status = 'awaiting_confirmation') then
    raise exception 'in_review';
  end if;

  select coalesce(array_agg(distinct k order by k), '{}') into v_addons from unnest(coalesce(p_addons, '{}')) as k;
  if v_addons && inv.addon_keys then raise exception 'already_owned'; end if;

  if inv.status = 'live' then
    if cardinality(v_addons) = 0 then raise exception 'nothing_to_buy'; end if;
    v_kind := 'upgrade';
    v_plan := coalesce(inv.plan_key, p_plan);
  else
    select * into pl from public.plans where key = p_plan and active;
    if not found then raise exception 'invalid_plan'; end if;
    v_plan := pl.key;
    v_price := (pl.prices ->> 'TND')::int;
  end if;

  select count(*), coalesce(sum((prices ->> 'TND')::int), 0) into v_found, v_options
  from public.addons where key = any (v_addons) and active and prices ? 'TND';
  if v_found <> cardinality(v_addons) then raise exception 'invalid_option'; end if;
  v_price := v_price + v_options;

  if 'custom_link' = any (v_addons) then
    v_slug := lower(trim(coalesce(p_slug, '')));
    if v_slug !~ '^[a-z0-9](?:[a-z0-9-]{1,46}[a-z0-9])$' then raise exception 'invalid_slug'; end if;
    perform pg_advisory_xact_lock(hashtext('slug:' || v_slug)); -- two hosts asking for the same link at once
    if not public.slug_is_free(v_slug, inv.id) then raise exception 'slug_taken'; end if;
  end if;

  if p_promo is not null and length(trim(p_promo)) > 0 then
    select * into promo from public.promo_codes p
    where upper(p.code) = upper(trim(p_promo))
      and p.kind in ('percent', 'amount')
      and (p.valid_from is null or p.valid_from <= now())
      and (p.valid_to is null or p.valid_to > now())
      and (p.max_uses is null or p.used_count < p.max_uses);
    if not found then raise exception 'invalid_promo'; end if;
    v_discount := case promo.kind
      when 'percent' then (v_price * least(greatest(promo.value, 0), 100)) / 100
      else least(greatest(promo.value, 0), v_price)
    end;
  end if;

  -- One open order per invitation: older unpaid ones are cancelled.
  update public.orders set status = 'cancelled'
  where invitation_id = inv.id and status in ('pending', 'rejected');

  insert into public.orders (user_id, invitation_id, plan_key, addon_keys, requested_slug, amount, list_price, discount, promo_code_id, kind)
  values (auth.uid(), inv.id, v_plan, v_addons, v_slug, v_price - v_discount, v_price, v_discount, promo.id, v_kind)
  returning * into o;

  if inv.status = 'draft' then
    perform set_config('babna.trusted', 'on', true);
    update public.invitations set status = 'awaiting_payment' where id = inv.id;
    perform set_config('babna.trusted', '', true);
  end if;

  insert into public.audit_log (actor_id, action, entity, entity_id, data)
  values (auth.uid(), 'order.create', 'orders', o.id::text, jsonb_build_object('reference', o.reference, 'amount', o.amount));
  return o;
end $$;

-- ---------------------------------------------------------------------------
-- Admin: confirm. Publishes a first order; adds the options; gives the chosen link.
-- p_slug lets the admin agree another link with the customer when theirs was taken meanwhile.
-- ---------------------------------------------------------------------------
drop function if exists public.admin_confirm_order(uuid, text);
create or replace function public.admin_confirm_order(p_order uuid, p_note text default null, p_slug text default null)
returns public.invitations
language plpgsql security definer set search_path = public as $$
declare
  o public.orders;
  inv public.invitations;
  v int;
  v_slug text;
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  select * into o from public.orders where id = p_order for update;
  if not found then raise exception 'not_found'; end if;
  if o.status not in ('pending', 'awaiting_confirmation') then raise exception 'invalid_status'; end if;
  select * into inv from public.invitations where id = o.invitation_id for update;

  v_slug := inv.slug;
  if 'custom_link' = any (o.addon_keys) then
    v_slug := coalesce(nullif(lower(trim(p_slug)), ''), o.requested_slug);
    if v_slug !~ '^[a-z0-9](?:[a-z0-9-]{1,46}[a-z0-9])$' then raise exception 'invalid_slug'; end if;
    perform pg_advisory_xact_lock(hashtext('slug:' || v_slug));
    if not public.slug_is_free(v_slug, inv.id) then raise exception 'slug_taken'; end if;
  end if;

  update public.orders
  set status = 'paid', paid_at = now(), admin_note = p_note,
      requested_slug = case when requested_slug is null then null else v_slug end
  where id = o.id;
  update public.payments set status = 'verified', verified_at = now(), verified_by = auth.uid()
  where order_id = o.id and status = 'pending';
  if o.promo_code_id is not null then
    update public.promo_codes set used_count = used_count + 1 where id = o.promo_code_id;
  end if;

  if v_slug <> inv.slug then
    delete from public.slug_aliases where slug = v_slug;
    if inv.published_version > 0 then
      insert into public.slug_aliases (slug, invitation_id) values (inv.slug, inv.id) on conflict (slug) do nothing;
    end if;
  end if;

  if o.kind = 'purchase' then
    -- Publish: the renderer reads only invitation_versions, never content_draft.
    v := inv.published_version + 1;
    insert into public.invitation_versions (invitation_id, version, content, theme, published_by)
    values (inv.id, v, inv.content_draft,
            jsonb_build_object('templateCode', inv.template_code, 'paletteIndex', inv.palette_index), auth.uid());
  end if;
  update public.invitations
  set status = 'live',
      plan_key = o.plan_key,
      published_version = coalesce(v, published_version),
      slug = v_slug,
      addon_keys = (select coalesce(array_agg(distinct k order by k), '{}') from unnest(inv.addon_keys || o.addon_keys) as k)
  where id = inv.id returning * into inv;

  insert into public.audit_log (actor_id, action, entity, entity_id, data)
  values (auth.uid(), 'order.confirm', 'orders', o.id::text, jsonb_build_object('reference', o.reference, 'note', p_note));
  return inv;
end $$;

-- Only signed-in users may call these; the functions check ownership or admin role themselves.
do $$
declare f text;
begin
  foreach f in array array[
    'public.create_order(uuid, text, text, text[], text)', 'public.admin_confirm_order(uuid, text, text)',
    'public.slug_is_free(text, uuid)'
  ] loop
    execute format('revoke execute on function %s from public', f);
    if exists (select 1 from pg_roles where rolname = 'anon') then
      execute format('revoke execute on function %s from anon', f);
    end if;
    if exists (select 1 from pg_roles where rolname = 'authenticated') then
      execute format('grant execute on function %s to authenticated', f);
    end if;
    if exists (select 1 from pg_roles where rolname = 'service_role') then
      execute format('grant execute on function %s to service_role', f);
    end if;
  end loop;
end $$;

-- The API sees the new functions at once.
notify pgrst, 'reload schema';
