-- Paid option "Version vidéo de l'ouverture" (key opening_video, spec: decisions.md 2026-12-22).
-- One row per film asked for. Only the server writes here (service role): the customer asks through a server action,
-- a GitHub Actions job films the live invitation, and the MP4 lands in the private bucket opening-videos.
-- Needs invitations.addon_keys (paid options, 59 DT migration).

create table public.opening_videos (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations (id) on delete cascade,
  lang text not null check (lang in ('fr', 'ar')),
  -- Version of the invitation that was filmed: the page tells the customer when it has changed since.
  version int not null,
  status text not null default 'queued' check (status in ('queued', 'rendering', 'ready', 'failed')),
  storage_key text,
  seconds numeric(5, 1),
  error text check (char_length(error) <= 500),
  created_at timestamptz not null default now(),
  finished_at timestamptz
);
create index opening_videos_invitation_idx on public.opening_videos (invitation_id, created_at desc);

alter table public.opening_videos enable row level security;
create policy opening_videos_select on public.opening_videos for select
  using (public.owns_invitation(invitation_id) or public.is_admin());

-- Asks for a film. The server has already checked who is asking; this checks that it is allowed, one at a time.
create or replace function public.request_opening_video(p_invitation uuid, p_lang text)
returns public.opening_videos
language plpgsql security definer set search_path = public as $$
declare
  inv public.invitations;
  v public.opening_videos;
begin
  select * into inv from public.invitations where id = p_invitation for update;
  if not found then raise exception 'not_found'; end if;
  if inv.status <> 'live' then raise exception 'not_live'; end if;
  if not ('opening_video' = any (inv.addon_keys)) then raise exception 'not_paid'; end if;

  -- A film that never came back (machine lost) must not block the customer.
  update public.opening_videos set status = 'failed', error = 'timeout', finished_at = now()
  where invitation_id = inv.id and status in ('queued', 'rendering') and created_at < now() - interval '30 minutes';
  if exists (select 1 from public.opening_videos where invitation_id = inv.id and status in ('queued', 'rendering')) then
    raise exception 'in_progress';
  end if;
  -- Fair use: each film takes a few of the free minutes. Failed ones do not count against the customer, up to a limit.
  if (select count(*) from public.opening_videos where invitation_id = inv.id and status = 'ready') >= 10
     or (select count(*) from public.opening_videos where invitation_id = inv.id and created_at > now() - interval '1 day') >= 6 then
    raise exception 'rate_limited';
  end if;

  insert into public.opening_videos (invitation_id, lang, version)
  values (inv.id, p_lang, inv.published_version) returning * into v;
  return v;
end $$;

do $$ begin
  revoke execute on function public.request_opening_video(uuid, text) from public;
  if exists (select 1 from pg_roles where rolname = 'anon') then
    revoke execute on function public.request_opening_video(uuid, text) from anon;
    revoke insert, update, delete on public.opening_videos from anon;
  end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    revoke execute on function public.request_opening_video(uuid, text) from authenticated;
    revoke insert, update, delete on public.opening_videos from authenticated;
  end if;
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant execute on function public.request_opening_video(uuid, text) to service_role;
  end if;
  -- Private bucket: the film is uploaded and downloaded through short-lived signed links only.
  if exists (select 1 from pg_namespace where nspname = 'storage') then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('opening-videos', 'opening-videos', false, 31457280, '{video/mp4}')
    on conflict (id) do nothing;
  end if;
end $$;
