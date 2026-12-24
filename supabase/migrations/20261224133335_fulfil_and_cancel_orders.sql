-- Warehouse and shop staff belong to one location, and only move that location's orders along.
alter table public.profiles add column location_id uuid references public.locations (id);

create index on public.profiles (location_id);

comment on column public.profiles.location_id is 'Where someone works. Warehouse and shop staff must have one.';

-- So far that's only the sample user, Tom Baker.
update public.profiles
set location_id = (select id from public.locations where name = 'Main Warehouse')
where 'fulfilment' = any (roles);

alter table public.profiles
  add constraint staff_have_a_location check (
    not ('fulfilment' = any (roles)) or location_id is not null
  );

-- A collection is never "dispatched". The screens show its "packed" as "Ready to collect" and its
-- "delivered" as "Collected".
alter table public.orders
  drop constraint orders_status_check,
  add constraint orders_status_check check (
    status in ('draft', 'confirmed', 'picking', 'packed', 'dispatched', 'delivered', 'cancelled')
  ),
  -- A cancelled order has the name only if it was confirmed first.
  drop constraint name_copied_when_confirmed,
  add constraint name_copied_when_confirmed check (
    case status
      when 'draft' then customer_name is null
      when 'cancelled' then true
      else customer_name is not null
    end
  );

alter table public.order_status_changes
  drop constraint order_status_changes_status_check,
  add constraint order_status_changes_status_check check (
    status in ('confirmed', 'picking', 'packed', 'dispatched', 'delivered', 'cancelled')
  );

-- Two more reasons for the stock history. The database adds these itself when items leave.
alter table public.stock_changes
  drop constraint reason_fits_quantity,
  add constraint reason_fits_quantity check (
    case reason
      when 'starting-stock' then quantity > 0
      when 'stock-arrived' then quantity > 0
      when 'sold-in-shop' then quantity < 0
      when 'damaged' then quantity < 0
      when 'miscounted' then true
      when 'order-dispatched' then quantity < 0
      when 'order-collected' then quantity < 0
      else false
    end
  );

-- A manager's own adjustments can't use them.
alter policy "Managers can adjust stock"
  on public.stock_changes
  with check (
    reason in ('stock-arrived', 'sold-in-shop', 'damaged', 'miscounted')
    and exists (
      select from public.profiles
      where id = (select auth.uid()) and 'manager' = any (roles)
    )
  );

-- Orders only move one step at a time, and only a draft's details can change.
create function private.check_order_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.status <> 'draft' and
    (new.customer_id, new.method, new.sending_location_id, new.address_line1, new.address_line2, new.town, new.postcode)
    is distinct from
    (old.customer_id, old.method, old.sending_location_id, old.address_line1, old.address_line2, old.town, old.postcode)
  then
    raise exception 'Only a draft order can be edited.' using errcode = 'check_violation';
  end if;

  if new.status <> old.status and not (
    case new.status
      when 'confirmed' then old.status = 'draft'
      when 'picking' then old.status = 'confirmed'
      when 'packed' then old.status = 'picking'
      when 'dispatched' then old.status = 'packed' and new.method = 'delivery'
      when 'delivered' then
        old.status = case new.method when 'delivery' then 'dispatched' else 'packed' end
      when 'cancelled' then old.status in ('draft', 'confirmed', 'picking', 'packed')
      else false
    end
  ) then
    raise exception 'An order can''t go from % to %.', old.status, new.status
      using errcode = 'check_violation';
  end if;

  return new;
end
$$;

-- Triggers run in alphabetical order, so this one comes before confirm_order and move_order.
create trigger check_order_change
  before update on public.orders
  for each row execute function private.check_order_change();

-- Everything that a step after confirming does. It's all or nothing, like confirming.
create function private.move_order()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  item record;
  -- A parcel leaves when it's dispatched. A collection leaves when the customer takes it.
  is_leaving boolean := new.status = 'dispatched'
    or (new.status = 'delivered' and new.method = 'collection');
  -- A draft has nothing set aside, so there's nothing to free.
  is_freed boolean := new.status = 'cancelled' and old.status <> 'draft';
begin
  if is_leaving or is_freed then
    -- The same order as in confirm_order, so two orders can't each wait for the other.
    for item in
      select variant_id, quantity from public.order_items
      where order_id = new.id
      order by variant_id
    loop
      update public.stock_levels
      set reserved = reserved - item.quantity
      where variant_id = item.variant_id and location_id = new.sending_location_id;

      -- Adding to the history takes it off the number on hand. See apply_stock_change.
      if is_leaving then
        insert into public.stock_changes (variant_id, location_id, quantity, reason, note)
        values (
          item.variant_id,
          new.sending_location_id,
          -item.quantity,
          case new.method when 'delivery' then 'order-dispatched' else 'order-collected' end,
          'Order ' || new.number
        );
      end if;
    end loop;
  end if;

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

create trigger move_order
  before update on public.orders
  for each row
  when (old.status <> new.status and new.status <> 'confirmed')
  execute function private.move_order();

revoke execute on all functions in schema private from public;

-- An order that was cancelled as a draft never reached the warehouse, so its staff still can't see it.
alter policy "Warehouse and shop staff can read confirmed orders"
  on public.orders
  using (
    customer_name is not null
    and exists (
      select from public.profiles
      where id = (select auth.uid()) and 'fulfilment' = any (roles)
    )
  );

-- These say who can change an order. check_order_change above says which changes make sense.
create policy "Staff can move their own location's orders along"
  on public.orders for update
  to authenticated
  using (
    status in ('confirmed', 'picking', 'packed', 'dispatched')
    and exists (
      select from public.profiles
      where id = (select auth.uid())
        and (
          'manager' = any (roles)
          or ('fulfilment' = any (roles) and location_id = sending_location_id)
        )
    )
  )
  with check (
    status in ('picking', 'packed', 'dispatched', 'delivered')
    and exists (
      select from public.profiles
      where id = (select auth.uid())
        and (
          'manager' = any (roles)
          or ('fulfilment' = any (roles) and location_id = sending_location_id)
        )
    )
  );

create policy "Managers can cancel orders that haven't left"
  on public.orders for update
  to authenticated
  using (
    status in ('draft', 'confirmed', 'picking', 'packed')
    and exists (
      select from public.profiles
      where id = (select auth.uid()) and 'manager' = any (roles)
    )
  )
  with check (
    status = 'cancelled'
    and exists (
      select from public.profiles
      where id = (select auth.uid()) and 'manager' = any (roles)
    )
  );
