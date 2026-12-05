-- Online RSVP (spec F-GST-01, F-GST-02).
-- Ceremony ids in invitation content are short text ids ("henna", "c1"...), not uuids, so the
-- guest's choice of ceremonies is stored as text. Replies can be changed by the guest later.
alter table public.rsvps alter column ceremony_ids drop default;
alter table public.rsvps alter column ceremony_ids type text[] using ceremony_ids::text[];
alter table public.rsvps alter column ceremony_ids set default '{}';
alter table public.rsvps drop constraint if exists rsvps_ceremony_ids_max;
alter table public.rsvps add constraint rsvps_ceremony_ids_max check (cardinality(ceremony_ids) <= 10);
alter table public.rsvps add column if not exists updated_at timestamptz not null default now();

-- Rate limit lookups (new replies per phone and invitation in the last hour).
create index if not exists rsvps_rate_idx on public.rsvps (invitation_id, ip_hash, created_at);

-- Guests never write directly: replies go through the server (service role). Owners read and
-- delete their replies through the policies of the first migration; nobody else can insert.
