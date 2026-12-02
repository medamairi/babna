-- "Publish changes" (spec section 8, F-LIV-02/03): the host of a live invitation publishes the
-- current draft as a new version. Guests' open pages pick it up through /api/v/<slug> within 10 s.
-- The server action validates the content first; this function checks ownership, the live status
-- and the plan's ceremony limit, then writes the version as a trusted server-side change.

create or replace function public.publish_invitation(p_invitation uuid, p_summary jsonb default '[]'::jsonb)
returns int
language plpgsql security definer set search_path = public as $$
declare
  inv public.invitations;
  max_ceremonies int;
  v int;
begin
  select * into inv from public.invitations where id = p_invitation for update;
  if not found or (inv.owner_id is distinct from auth.uid() and not public.is_admin()) then
    raise exception 'not_found';
  end if;
  if inv.status <> 'live' then raise exception 'not_live'; end if;

  select (limits ->> 'ceremonies')::int into max_ceremonies from public.plans where key = inv.plan_key;
  if max_ceremonies is not null
     and jsonb_array_length(coalesce(inv.content_draft -> 'ceremonies', '[]'::jsonb)) > max_ceremonies then
    raise exception 'plan_limit';
  end if;

  v := inv.published_version + 1;
  insert into public.invitation_versions (invitation_id, version, content, theme, change_summary, published_by)
  values (inv.id, v, inv.content_draft,
          jsonb_build_object('templateCode', inv.template_code, 'paletteIndex', inv.palette_index),
          coalesce(p_summary, '[]'::jsonb), auth.uid());

  perform set_config('babna.trusted', 'on', true);
  update public.invitations set published_version = v where id = inv.id;
  perform set_config('babna.trusted', '', true);

  insert into public.audit_log (actor_id, action, entity, entity_id, data)
  values (auth.uid(), 'invitation.publish', 'invitations', inv.id::text, jsonb_build_object('version', v));
  return v;
end $$;

do $$ begin
  revoke execute on function public.publish_invitation(uuid, jsonb) from public;
  if exists (select 1 from pg_roles where rolname = 'anon') then
    revoke execute on function public.publish_invitation(uuid, jsonb) from anon;
  end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    grant execute on function public.publish_invitation(uuid, jsonb) to authenticated;
  end if;
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant execute on function public.publish_invitation(uuid, jsonb) to service_role;
  end if;
end $$;
