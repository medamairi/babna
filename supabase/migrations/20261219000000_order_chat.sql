-- Order chat: one conversation per order between the customer and Babna.
-- The customer sends the payment proof and questions there, the admin answers, and the site adds
-- a line when the order is created, confirmed or refused. Nobody writes to the table directly:
-- messages go through post_order_message (customer or admin) and the trigger below (site lines).

create table public.order_messages (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  author_id uuid references auth.users (id) on delete set null,
  sender text not null check (sender in ('customer', 'admin', 'system')),
  -- Site lines: created, paid, rejected, cancelled. Customer proofs: proof. Plain messages: null.
  event text check (event in ('created', 'proof', 'paid', 'rejected', 'cancelled')),
  body text check (char_length(body) <= 2000),
  asset_id uuid references public.media_assets (id) on delete set null,
  created_at timestamptz not null default now()
);
create index order_messages_order_idx on public.order_messages (order_id, created_at);

-- When the customer last opened the order page: newer messages from Babna show as unread.
alter table public.orders add column customer_seen_at timestamptz;

alter table public.order_messages enable row level security;
create policy order_messages_select on public.order_messages for select
  using (public.is_admin() or exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid()));

-- Customer or admin posts a message (text and/or the payment proof already uploaded by the server).
create or replace function public.post_order_message(p_order uuid, p_body text, p_asset uuid default null, p_event text default null)
returns public.order_messages
language plpgsql security definer set search_path = public as $$
declare
  o public.orders;
  admin boolean := public.is_admin();
  m public.order_messages;
  v_body text := nullif(trim(coalesce(p_body, '')), '');
begin
  if auth.uid() is null then raise exception 'unauthenticated'; end if;
  select * into o from public.orders where id = p_order;
  if not found or (o.user_id <> auth.uid() and not admin) then raise exception 'not_found'; end if;
  if v_body is null and p_asset is null then raise exception 'empty_message'; end if;
  if char_length(v_body) > 2000 then raise exception 'invalid'; end if;
  if p_event is not null and p_event <> 'proof' then raise exception 'invalid'; end if;
  if p_asset is not null and not exists (
    select 1 from public.media_assets where id = p_asset and owner_id = o.user_id and kind = 'payment_proof'
  ) then raise exception 'invalid_asset'; end if;

  insert into public.order_messages (order_id, author_id, sender, event, body, asset_id)
  values (o.id, auth.uid(), case when o.user_id = auth.uid() then 'customer' else 'admin' end, p_event, v_body, p_asset)
  returning * into m;
  if m.sender = 'customer' then
    update public.orders set customer_seen_at = now() where id = o.id;
  end if;
  return m;
end $$;

-- The customer opened the order page: Babna's messages so far are read.
create or replace function public.mark_order_seen(p_order uuid) returns void
language sql security definer set search_path = public as $$
  update public.orders set customer_seen_at = now() where id = p_order and user_id = auth.uid();
$$;

-- Site lines in the chat when an order is created, confirmed, refused or cancelled.
create or replace function public.order_chat_event() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    insert into public.order_messages (order_id, sender, event) values (new.id, 'system', 'created');
  elsif new.status is distinct from old.status and new.status in ('paid', 'rejected', 'cancelled') then
    insert into public.order_messages (order_id, sender, event, body)
    values (new.id, 'system', new.status::text, case when new.status = 'rejected' then new.admin_note end);
  end if;
  return new;
end $$;
create trigger orders_chat_event after insert or update of status on public.orders
  for each row execute function public.order_chat_event();

-- Orders made before the chat existed start with their "created" line too.
insert into public.order_messages (order_id, sender, event, created_at)
select id, 'system', 'created', created_at from public.orders o
where not exists (select 1 from public.order_messages m where m.order_id = o.id);

do $$
declare f text;
begin
  foreach f in array array['public.post_order_message(uuid, text, uuid, text)', 'public.mark_order_seen(uuid)'] loop
    execute format('revoke execute on function %s from public', f);
    if exists (select 1 from pg_roles where rolname = 'anon') then
      execute format('revoke execute on function %s from anon', f);
    end if;
    if exists (select 1 from pg_roles where rolname = 'authenticated') then
      execute format('grant execute on function %s to authenticated', f);
    end if;
  end loop;
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant execute on function public.post_order_message(uuid, text, uuid, text) to service_role;
    grant execute on function public.mark_order_seen(uuid) to service_role;
  end if;
end $$;
