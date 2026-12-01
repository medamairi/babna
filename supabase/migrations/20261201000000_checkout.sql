-- M5: checkout, manual payment, admin confirmation and publishing.
-- Every money and status change happens in these security-definer functions, so hosts can
-- never mark an order paid or publish without an admin (spec: only the server marks paid).

-- ---------------------------------------------------------------------------
-- Settings editable by admins (configuration, not code)
-- ---------------------------------------------------------------------------
create table public.app_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.app_settings enable row level security;
create policy app_settings_read on public.app_settings for select using (true);
create policy app_settings_admin on public.app_settings for all using (public.is_admin()) with check (public.is_admin());

-- Launch offer (spec 4.9): the first 100 customers get Prestige at the Premium price.
insert into public.app_settings (key, value) values
  ('launch_offer', '{"active": true, "plan": "prestige", "priceOf": "premium", "limit": 100}')
on conflict (key) do nothing;

-- ---------------------------------------------------------------------------
-- Orders: kind (first purchase or upgrade), discount, launch offer, admin note
-- ---------------------------------------------------------------------------
alter table public.orders
  add column kind text not null default 'purchase' check (kind in ('purchase', 'upgrade')),
  add column list_price int not null default 0,
  add column discount int not null default 0,
  add column launch_offer boolean not null default false,
  add column admin_note text,
  add column paid_at timestamptz;
create index orders_status_idx on public.orders (status, proof_uploaded_at);
create index orders_invitation_idx on public.orders (invitation_id);

-- ---------------------------------------------------------------------------
-- Trusted server-side updates bypass the invitation guard (set only inside the functions below)
-- ---------------------------------------------------------------------------
create or replace function public.guard_invitation_update() returns trigger
language plpgsql as $$
begin
  if auth.role() = 'authenticated' and not public.is_admin()
     and coalesce(current_setting('babna.trusted', true), '') <> 'on' then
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

-- How many launch-offer places are left (0 when the offer is off). Public: shown on the pricing page.
create or replace function public.launch_offer_remaining() returns int
language sql stable security definer set search_path = public as $$
  select case when coalesce((s.value ->> 'active')::boolean, false)
    then greatest((s.value ->> 'limit')::int - (select count(*) from public.orders where launch_offer and status = 'paid')::int, 0)
    else 0 end
  from public.app_settings s where s.key = 'launch_offer';
$$;

-- ---------------------------------------------------------------------------
-- Promo code preview (the code table itself stays admin-only)
-- ---------------------------------------------------------------------------
create or replace function public.promo_preview(p_code text)
returns table (kind text, value int)
language sql stable security definer set search_path = public as $$
  select p.kind, p.value from public.promo_codes p
  where upper(p.code) = upper(trim(p_code))
    and p.kind in ('percent', 'amount')
    and (p.valid_from is null or p.valid_from <= now())
    and (p.valid_to is null or p.valid_to > now())
    and (p.max_uses is null or p.used_count < p.max_uses)
    and auth.uid() is not null
  limit 1;
$$;

-- ---------------------------------------------------------------------------
-- Host: create an order (price computed here, never sent by the browser)
-- ---------------------------------------------------------------------------
create or replace function public.create_order(p_invitation uuid, p_plan text, p_promo text default null)
returns public.orders
language plpgsql security definer set search_path = public as $$
declare
  inv public.invitations;
  pl public.plans;
  current_plan public.plans;
  promo public.promo_codes;
  offer jsonb;
  offer_used int;
  v_kind text := 'purchase';
  v_list int;
  v_price int;
  v_discount int := 0;
  v_offer boolean := false;
  o public.orders;
begin
  if auth.uid() is null then raise exception 'unauthenticated'; end if;

  select * into inv from public.invitations where id = p_invitation and owner_id = auth.uid() for update;
  if not found then raise exception 'not_found'; end if;
  if inv.status = 'archived' then raise exception 'archived'; end if;

  select * into pl from public.plans where key = p_plan and active;
  if not found then raise exception 'invalid_plan'; end if;
  v_list := (pl.prices ->> 'TND')::int;
  v_price := v_list;

  if exists (select 1 from public.orders where invitation_id = inv.id and status = 'awaiting_confirmation') then
    raise exception 'in_review';
  end if;

  if inv.status = 'live' then
    -- Upgrade (F-PAY-08): pay the difference with the current plan's list price.
    select * into current_plan from public.plans where key = inv.plan_key;
    if not found or pl.sort <= current_plan.sort then raise exception 'not_an_upgrade'; end if;
    v_kind := 'upgrade';
    v_price := v_list - (current_plan.prices ->> 'TND')::int;
  else
    select value into offer from public.app_settings where key = 'launch_offer';
    if offer is not null and (offer ->> 'active')::boolean and offer ->> 'plan' = p_plan then
      select count(*) into offer_used from public.orders where launch_offer and status = 'paid';
      if offer_used < (offer ->> 'limit')::int then
        select (prices ->> 'TND')::int into v_price from public.plans where key = offer ->> 'priceOf';
        v_offer := v_price is not null;
        v_price := coalesce(v_price, v_list);
      end if;
    end if;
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

  insert into public.orders (user_id, invitation_id, plan_key, amount, list_price, discount, launch_offer, promo_code_id, kind)
  values (auth.uid(), inv.id, p_plan, v_price - v_discount, v_list, v_discount, v_offer, promo.id, v_kind)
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
-- Host: declare a payment (screenshot and/or transaction number)
-- ---------------------------------------------------------------------------
create or replace function public.submit_payment_proof(p_order uuid, p_method text, p_ref text, p_asset uuid)
returns public.orders
language plpgsql security definer set search_path = public as $$
declare
  o public.orders;
begin
  if auth.uid() is null then raise exception 'unauthenticated'; end if;
  if p_method not in ('flouci', 'd17', 'transfer') then raise exception 'invalid_method'; end if;
  if coalesce(length(trim(p_ref)), 0) = 0 and p_asset is null then raise exception 'proof_required'; end if;
  if length(p_ref) > 120 then raise exception 'invalid_ref'; end if;

  select * into o from public.orders where id = p_order and user_id = auth.uid() for update;
  if not found then raise exception 'not_found'; end if;
  if o.status not in ('pending', 'rejected') then raise exception 'invalid_status'; end if;
  if p_asset is not null and not exists (
    select 1 from public.media_assets where id = p_asset and owner_id = auth.uid() and kind = 'payment_proof'
  ) then raise exception 'invalid_asset'; end if;

  insert into public.payments (order_id, provider, method, provider_ref, amount, currency, proof_asset_id)
  values (o.id, 'manual', p_method, nullif(trim(p_ref), ''), o.amount, o.currency, p_asset);

  update public.orders set status = 'awaiting_confirmation', proof_uploaded_at = now(), admin_note = null
  where id = o.id returning * into o;
  return o;
end $$;

-- ---------------------------------------------------------------------------
-- Admin: confirm (publishes the invitation) or reject
-- ---------------------------------------------------------------------------
create or replace function public.admin_confirm_order(p_order uuid, p_note text default null)
returns public.invitations
language plpgsql security definer set search_path = public as $$
declare
  o public.orders;
  inv public.invitations;
  v int;
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  select * into o from public.orders where id = p_order for update;
  if not found then raise exception 'not_found'; end if;
  if o.status not in ('pending', 'awaiting_confirmation') then raise exception 'invalid_status'; end if;

  update public.orders set status = 'paid', paid_at = now(), admin_note = p_note where id = o.id;
  update public.payments set status = 'verified', verified_at = now(), verified_by = auth.uid()
  where order_id = o.id and status = 'pending';
  if o.promo_code_id is not null then
    update public.promo_codes set used_count = used_count + 1 where id = o.promo_code_id;
  end if;

  select * into inv from public.invitations where id = o.invitation_id for update;
  if o.kind = 'upgrade' then
    update public.invitations set plan_key = o.plan_key where id = inv.id returning * into inv;
  else
    -- Publish: the renderer reads only invitation_versions, never content_draft.
    v := inv.published_version + 1;
    insert into public.invitation_versions (invitation_id, version, content, theme, published_by)
    values (inv.id, v, inv.content_draft,
            jsonb_build_object('templateCode', inv.template_code, 'paletteIndex', inv.palette_index), auth.uid());
    update public.invitations
    set status = 'live', plan_key = o.plan_key, published_version = v
    where id = inv.id returning * into inv;
  end if;

  insert into public.audit_log (actor_id, action, entity, entity_id, data)
  values (auth.uid(), 'order.confirm', 'orders', o.id::text, jsonb_build_object('reference', o.reference, 'note', p_note));
  return inv;
end $$;

create or replace function public.admin_reject_order(p_order uuid, p_note text)
returns public.orders
language plpgsql security definer set search_path = public as $$
declare
  o public.orders;
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  select * into o from public.orders where id = p_order for update;
  if not found then raise exception 'not_found'; end if;
  if o.status <> 'awaiting_confirmation' then raise exception 'invalid_status'; end if;
  update public.payments set status = 'rejected', verified_at = now(), verified_by = auth.uid()
  where order_id = o.id and status = 'pending';
  update public.orders set status = 'rejected', admin_note = p_note where id = o.id returning * into o;
  insert into public.audit_log (actor_id, action, entity, entity_id, data)
  values (auth.uid(), 'order.reject', 'orders', o.id::text, jsonb_build_object('reference', o.reference, 'note', p_note));
  return o;
end $$;

-- Only signed-in users may call these; the functions check ownership or admin role themselves.
do $$
declare f text;
begin
  foreach f in array array[
    'public.create_order(uuid, text, text)', 'public.submit_payment_proof(uuid, text, text, uuid)',
    'public.admin_confirm_order(uuid, text)', 'public.admin_reject_order(uuid, text)', 'public.promo_preview(text)'
  ] loop
    execute format('revoke execute on function %s from public', f);
    if exists (select 1 from pg_roles where rolname = 'anon') then
      execute format('revoke execute on function %s from anon', f);
    end if;
    if exists (select 1 from pg_roles where rolname = 'authenticated') then
      execute format('grant execute on function %s to authenticated', f);
    end if;
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- Private bucket for payment proofs (uploads go through the server with type and size checks)
-- ---------------------------------------------------------------------------
do $$ begin
  if exists (select 1 from pg_namespace where nspname = 'storage') then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('payment-proofs', 'payment-proofs', false, 5242880,
            array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
    on conflict (id) do nothing;
  end if;
end $$;
