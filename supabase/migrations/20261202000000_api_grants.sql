-- Newer Supabase projects no longer give the API roles access to tables created in SQL.
-- Grant it explicitly. Row Level Security (enabled on every table) still decides which rows
-- each role can see or change; these grants only let the API reach the tables at all.
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'anon')
     and exists (select 1 from pg_roles where rolname = 'authenticated')
     and exists (select 1 from pg_roles where rolname = 'service_role') then
    grant usage on schema public to anon, authenticated, service_role;
    grant select, insert, update, delete on all tables in schema public to anon, authenticated;
    grant all on all tables in schema public to service_role;
    grant usage, select on all sequences in schema public to anon, authenticated, service_role;
    grant execute on function public.launch_offer_remaining() to anon, authenticated;
    grant execute on function public.is_admin() to anon, authenticated;
    grant execute on function public.owns_invitation(uuid) to anon, authenticated;
    grant execute on all functions in schema public to service_role;
    -- Tables added by later migrations get the same access.
    alter default privileges in schema public grant select, insert, update, delete on tables to anon, authenticated;
    alter default privileges in schema public grant all on tables to service_role;
    alter default privileges in schema public grant usage, select on sequences to anon, authenticated, service_role;
  end if;
end $$;
