-- Favourites point at the stable template code (S1, N1…) so the browser-only favourites a
-- visitor collects before signing up can be merged without a catalogue lookup.
drop table if exists public.favourites;

create table public.favourites (
  user_id uuid not null references auth.users (id) on delete cascade,
  template_code text not null references public.templates (code) on update cascade on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, template_code)
);

alter table public.favourites enable row level security;
create policy favourites_own on public.favourites for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Invitations also reference the template by code from the editor.
alter table public.invitations add column if not exists template_code text references public.templates (code);
alter table public.invitations alter column template_id drop not null;
