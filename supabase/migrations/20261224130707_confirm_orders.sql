-- How many are promised to confirmed orders. On hand minus reserved is what's still available.
-- The second check is what stops the last item being promised twice, or taken off while it's promised.
alter table public.stock_levels
  add column reserved integer not null default 0,
  add constraint reserved_never_below_zero check (reserved >= 0),
  add constraint reserved_fits_on_hand check (reserved <= on_hand);

comment on column public.stock_levels.reserved is 'How many are promised to confirmed orders. They are still physically there.';

-- An order can now be confirmed. Later stages add the other statuses.
alter table public.orders
  drop constraint orders_status_check,
  add constraint orders_status_check check (status in ('draft', 'confirmed')),
  -- A copy, made when the order is confirmed. Warehouse and shop staff need the name, but they
  -- can't look customers up.
  add column customer_name text,
  add constraint name_copied_when_confirmed check ((status = 'draft') = (customer_name is null));

comment on table public.orders is 'Sales orders. A draft has no prices of its own: it uses the current ones until it is confirmed.';

-- Copied from the product when the order is confirmed, so later price changes don't affect it.
alter table public.order_items
  add column unit_price_pence integer check (unit_price_pence between 1 and 1000000);

comment on column public.order_items.unit_price_pence is 'The fixed price. Empty while the order is a draft.';

-- The app can't fill in the fixed price itself.
revoke insert on public.order_items from authenticated;
grant insert (order_id, variant_id, quantity) on public.order_items to authenticated;

-- When an order reached each status after Draft, and who moved it there.
create table public.order_status_changes (
  order_id uuid not null references public.orders (id),
  status text not null check (status in ('confirmed')),
  -- The name is copied, so it still shows if the person leaves.
  changed_by uuid references public.profiles (id) on delete set null,
  changed_by_name text not null,
  changed_at timestamptz not null default now(),
  primary key (order_id, status)
);

create index on public.order_status_changes (changed_by);

comment on table public.order_status_changes is 'Who moved each order to each status, and when. The database adds the rows itself.';

-- Everything that confirming an order does. It's all or nothing: if any item can't be reserved, the
-- order stays a draft.
create function private.confirm_order()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  item record;
begin
  -- Always in the same order, so two orders with the same items can't each wait for the other.
  for item in
    select variant_id, quantity from public.order_items
    where order_id = new.id
    order by variant_id
  loop
    -- If two people want the last one, the second waits here for the first, and is then refused.
    update public.stock_levels
    set reserved = reserved + item.quantity
    where variant_id = item.variant_id and location_id = new.sending_location_id;

    if not found then
      raise exception 'That location does not stock one of the items.' using errcode = 'check_violation';
    end if;
  end loop;

  update public.order_items
  set unit_price_pence = products.price_pence
  from public.product_variants
  join public.products on products.id = product_variants.product_id
  where order_items.order_id = new.id and product_variants.id = order_items.variant_id;

  new.customer_name := (select name from public.customers where id = new.customer_id);

  insert into public.order_status_changes (order_id, status, changed_by, changed_by_name)
  values (
    new.id,
    new.status,
    (select auth.uid()),
    coalesce((select name from public.profiles where id = (select auth.uid())), 'Sample data')
  );

  return new;
end
$$;

create trigger confirm_order
  before update on public.orders
  for each row
  when (old.status = 'draft' and new.status = 'confirmed')
  execute function private.confirm_order();

revoke execute on all functions in schema private from public;

-- Sales staff and the manager can confirm a draft. After that, nobody can change the order or its
-- items, because the rules only let them change a draft.
grant update (status) on public.orders to authenticated;

alter policy "Sales staff and managers can edit draft orders"
  on public.orders
  with check (
    status in ('draft', 'confirmed')
    and exists (
      select from public.profiles
      where id = (select auth.uid()) and roles && array['sales', 'manager']
    )
  );
alter policy "Sales staff and managers can edit draft orders"
  on public.orders rename to "Sales staff and managers can edit and confirm draft orders";

-- Warehouse and shop staff can see an order once it's confirmed.
create policy "Warehouse and shop staff can read confirmed orders"
  on public.orders for select
  to authenticated
  using (
    status <> 'draft'
    and exists (
      select from public.profiles
      where id = (select auth.uid()) and 'fulfilment' = any (roles)
    )
  );

alter table public.order_status_changes enable row level security;
revoke all on public.order_status_changes from anon, authenticated;
grant select on public.order_status_changes to authenticated;

create policy "People who can read an order can read its status changes"
  on public.order_status_changes for select
  to authenticated
  using (exists (select from public.orders where id = order_id));

-- Confirms a draft order. Gives false, and changes nothing, if the order has been saved or confirmed
-- since it was opened. `items_pence` is what the items added up to on the screen: if a price has
-- changed since, the order isn't confirmed, so nobody agrees to a total they haven't seen.
-- It runs with the rights of the person using the app, so the rules above still apply.
create function public.confirm_order(id uuid, version integer, items_pence bigint)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
#variable_conflict use_column
begin
  update public.orders
  set status = 'confirmed'
  where id = confirm_order.id
    and version = confirm_order.version
    and status = 'draft';

  if not found then return false; end if;

  -- Checked against the prices that were just fixed. An error here undoes the update above.
  if confirm_order.items_pence is distinct from (
    select sum(unit_price_pence * quantity::bigint)
    from public.order_items
    where order_id = confirm_order.id
  ) then
    raise exception 'A price has changed since the order was opened.' using errcode = 'PRICE';
  end if;

  return true;
end
$$;

revoke execute on function public.confirm_order from public, anon;
grant execute on function public.confirm_order to authenticated;
