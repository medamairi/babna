-- Data retention promised in the privacy policy (/confidentialite) and spec section 2:
-- guest answers (RSVP and Mabrouk wishes) are deleted 12 months after the event, unless the host
-- asked to keep them longer; payment screenshots are deleted 12 months after they were sent.
-- A daily GitHub Actions job (.github/workflows/retention.yml, scripts/retention/purge.mjs) runs these
-- functions with the service key. Only the service role can call them.

-- Set by Babna when a host asks to keep guest answers longer.
alter table public.invitations add column if not exists guest_data_keep_until timestamptz;

-- Last moment of the event: the latest start or end of its ceremonies, else the fallback.
create or replace function public.invitation_event_date(p_content jsonb, p_fallback timestamptz)
returns timestamptz language sql stable set search_path = public as $$
  select coalesce(
    max(greatest((c ->> 'startsAt')::timestamptz, coalesce((c ->> 'endsAt')::timestamptz, (c ->> 'startsAt')::timestamptz))),
    p_fallback)
  from jsonb_array_elements(
    case when jsonb_typeof(p_content -> 'ceremonies') = 'array' then p_content -> 'ceremonies' else '[]'::jsonb end) c
  where c ->> 'startsAt' is not null;
$$;

-- Deletes the guest answers of every invitation whose event ended more than p_months ago.
create or replace function public.purge_expired_guest_data(p_months int default 12)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  n_rsvps int;
  n_wishes int;
begin
  create temp table expired_invitations on commit drop as
    select i.id from public.invitations i
    where coalesce(i.event_end_at, public.invitation_event_date(i.content_draft, i.updated_at))
            < now() - make_interval(months => p_months)
      and (i.guest_data_keep_until is null or i.guest_data_keep_until < now());
  delete from public.rsvps where invitation_id in (select id from expired_invitations);
  get diagnostics n_rsvps = row_count;
  delete from public.mabrouk_messages where invitation_id in (select id from expired_invitations);
  get diagnostics n_wishes = row_count;
  drop table expired_invitations;
  return jsonb_build_object('rsvps', n_rsvps, 'mabrouk_messages', n_wishes);
end $$;

-- Payment screenshots older than p_months: the job deletes their files through the Storage API
-- (direct deletes from storage tables are not allowed), then calls forget_payment_proofs.
create or replace function public.expired_payment_proofs(p_months int default 12)
returns table (id uuid, storage_key text) language sql stable security definer set search_path = public as $$
  select a.id, a.storage_key from public.media_assets a
  where a.kind = 'payment_proof' and a.created_at < now() - make_interval(months => p_months)
  order by a.created_at
  limit 500;
$$;

-- Removes the database rows of deleted screenshots. Payments and chat lines stay, without the file.
create or replace function public.forget_payment_proofs(p_ids uuid[])
returns int language plpgsql security definer set search_path = public as $$
declare n int;
begin
  update public.payments set proof_asset_id = null where proof_asset_id = any (p_ids);
  delete from public.media_assets where id = any (p_ids) and kind = 'payment_proof';
  get diagnostics n = row_count;
  return n;
end $$;

revoke execute on function public.purge_expired_guest_data(int) from public;
revoke execute on function public.expired_payment_proofs(int) from public;
revoke execute on function public.forget_payment_proofs(uuid[]) from public;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    revoke execute on function public.purge_expired_guest_data(int) from anon, authenticated;
    revoke execute on function public.expired_payment_proofs(int) from anon, authenticated;
    revoke execute on function public.forget_payment_proofs(uuid[]) from anon, authenticated;
    grant execute on function public.purge_expired_guest_data(int) to service_role;
    grant execute on function public.expired_payment_proofs(int) to service_role;
    grant execute on function public.forget_payment_proofs(uuid[]) to service_role;
  end if;
end $$;
