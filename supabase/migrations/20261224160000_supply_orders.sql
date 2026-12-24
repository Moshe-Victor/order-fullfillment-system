-- A transfer that was made for an order. Its items stay promised to that order when they arrive.
alter table public.transfers add column order_id uuid references public.orders (id);

create index on public.transfers (order_id);

comment on column public.transfers.order_id is 'The order it was made for. Empty if someone asked for it themselves. The database fills it in.';

-- An order waits until everything is set aside at its sending location.
alter table public.order_items
  add column reserved_quantity integer not null default 0,
  add column missing_quantity integer not null default 0,
  add constraint reserved_fits_quantity check (reserved_quantity between 0 and quantity),
  add constraint missing_fits_reserved check (missing_quantity between 0 and reserved_quantity);

comment on column public.order_items.reserved_quantity is 'How many are set aside for the order at its sending location right now.';
comment on column public.order_items.missing_quantity is 'How many of those staff can''t find. The manager then decides what to do.';

-- Orders that were confirmed before this change had everything set aside.
update public.order_items
set reserved_quantity = quantity
from public.orders
where orders.id = order_items.order_id and orders.status in ('confirmed', 'picking', 'packed');

-- An order's history can now show three more things, and they can happen more than once.
alter table public.order_status_changes
  drop constraint order_status_changes_pkey,
  drop constraint order_status_changes_status_check,
  add column id bigint generated always as identity primary key,
  add constraint order_status_changes_status_check check (
    status in (
      'confirmed', 'picking', 'packed', 'dispatched', 'delivered', 'cancelled',
      'items-missing', 'items-found', 'items-replaced'
    )
  );

create index on public.order_status_changes (order_id);

comment on table public.order_status_changes is 'Who moved each order to each status, or dealt with missing items, and when. The database adds the rows itself.';

-- One more reason for the stock history. The database adds it when missing items are given up on.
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
      when 'transfer-sent' then quantity < 0
      when 'transfer-received' then quantity > 0
      when 'not-found' then quantity < 0
      else false
    end
  );

create function private.record_order_change(order_id uuid, status text)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.order_status_changes (order_id, status, changed_by, changed_by_name)
  values (
    record_order_change.order_id,
    record_order_change.status,
    (select auth.uid()),
    coalesce((select name from public.profiles where id = (select auth.uid())), 'Sample data')
  );
$$;

-- Makes anyone else who needs these stock numbers wait until this change is finished. It covers every
-- location, because an order can be supplied from any of them. Everything that changes stock locks in
-- the same order (an order, then its transfers, then stock by item and location), so two changes can't
-- each wait for the other.
create function private.lock_order_stock(order_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform from public.stock_levels
  join public.order_items on order_items.variant_id = stock_levels.variant_id
  where order_items.order_id = lock_order_stock.order_id
  order by stock_levels.variant_id, stock_levels.location_id
  for update of stock_levels;
end
$$;

-- Sets items aside for an order. `supplies` lists an item, a location and how many to take from it.
-- What's at the sending location is reserved there. Each other location gets one transfer request.
create function private.supply_order(placed public.orders, supplies jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  source_id uuid;
  new_transfer_id uuid;
begin
  -- The check on this table refuses it if that's more than are available.
  update public.stock_levels
  set reserved = reserved + supply.quantity
  from jsonb_to_recordset(supplies) as supply (variant_id uuid, from_location_id uuid, quantity integer)
  where supply.from_location_id = placed.sending_location_id
    and stock_levels.variant_id = supply.variant_id
    and stock_levels.location_id = placed.sending_location_id;

  update public.order_items
  set reserved_quantity = reserved_quantity + supply.quantity
  from jsonb_to_recordset(supplies) as supply (variant_id uuid, from_location_id uuid, quantity integer)
  where supply.from_location_id = placed.sending_location_id
    and order_items.order_id = placed.id
    and order_items.variant_id = supply.variant_id;

  for source_id in
    select locations.id
    from public.locations
    where locations.id <> placed.sending_location_id
      and locations.id in (
        select supply.from_location_id
        from jsonb_to_recordset(supplies) as supply (from_location_id uuid)
      )
    order by locations.kind = 'shop', locations.name
  loop
    new_transfer_id := gen_random_uuid();

    insert into public.transfers (id, from_location_id, to_location_id, reason, order_id)
    values (
      new_transfer_id,
      source_id,
      placed.sending_location_id,
      case placed.method when 'collection' then 'customer-collection' else 'complete-an-order' end,
      placed.id
    );

    -- This reserves them where they'll leave from. See reserve_transfer_items.
    insert into public.transfer_items (transfer_id, variant_id, quantity)
    select new_transfer_id, supply.variant_id, supply.quantity
    from jsonb_to_recordset(supplies) as supply (variant_id uuid, from_location_id uuid, quantity integer)
    where supply.from_location_id = source_id;
  end loop;
end
$$;

-- Confirming takes what it can from the sending location, then from the warehouse, then from the
-- shops by name. It's still all or nothing: if there isn't enough anywhere, the order stays a draft.
-- src/modules/orders/domain/order-supply.ts has the same rule, to show it before confirming.
create or replace function private.confirm_order()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  supplies jsonb;
begin
  -- If two people want the last one, the second waits here for the first, and is then refused.
  perform private.lock_order_stock(new.id);

  select jsonb_agg(
    jsonb_build_object('variant_id', variant_id, 'from_location_id', location_id, 'quantity', taken)
  )
  into supplies
  from (
    select
      variant_id,
      location_id,
      -- What this location has, up to what the ones before it couldn't cover.
      least(available, quantity - coalesce(sum(available) over (
        partition by variant_id order by place rows between unbounded preceding and 1 preceding
      ), 0)) as taken
    from (
      select
        order_items.variant_id,
        order_items.quantity,
        stock_levels.location_id,
        stock_levels.on_hand - stock_levels.reserved as available,
        row_number() over (
          partition by order_items.variant_id
          order by locations.id <> new.sending_location_id, locations.kind = 'shop', locations.name
        ) as place
      from public.order_items
      join public.stock_levels on stock_levels.variant_id = order_items.variant_id
      join public.locations on locations.id = stock_levels.location_id
      where order_items.order_id = new.id
    ) as stock
  ) as shares
  where taken > 0;

  if exists (
    select from public.order_items
    where order_id = new.id
      and quantity > coalesce((
        select sum(supply.quantity)
        from jsonb_to_recordset(supplies) as supply (variant_id uuid, quantity integer)
        where supply.variant_id = order_items.variant_id
      ), 0)
  ) then
    raise exception 'There is not enough stock in any location.' using errcode = 'check_violation';
  end if;

  perform private.supply_order(new, supplies);

  update public.order_items
  set unit_price_pence = products.price_pence
  from public.product_variants
  join public.products on products.id = product_variants.product_id
  where order_items.order_id = new.id and product_variants.id = order_items.variant_id;

  new.customer_name := (select name from public.customers where id = new.customer_id);

  perform private.record_order_change(new.id, new.status);

  return new;
end
$$;

create or replace function private.check_order_change()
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

  -- Each order goes out complete.
  if new.status <> old.status and new.status in ('picking', 'packed') and exists (
    select from public.order_items
    where order_id = new.id and (reserved_quantity < quantity or missing_quantity > 0)
  ) then
    raise exception 'The order is still waiting for some of its items.' using errcode = 'check_violation';
  end if;

  return new;
end
$$;

-- Takes items that staff couldn't find off the stock, so they aren't promised to anyone else. If they
-- turn up later, a manager can add them again.
create function private.give_up_on_missing_items(placed public.orders)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.stock_levels
  set reserved = reserved - order_items.missing_quantity
  from public.order_items
  where order_items.order_id = placed.id
    and stock_levels.variant_id = order_items.variant_id
    and stock_levels.location_id = placed.sending_location_id;

  insert into public.stock_changes (variant_id, location_id, quantity, reason, note)
  select variant_id, placed.sending_location_id, -missing_quantity, 'not-found', 'Order ' || placed.number
  from public.order_items
  where order_id = placed.id and missing_quantity > 0;

  update public.order_items
  set reserved_quantity = reserved_quantity - missing_quantity, missing_quantity = 0
  where order_id = placed.id and missing_quantity > 0;
end
$$;

create or replace function private.move_order()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  -- A parcel leaves when it's dispatched. A collection leaves when the customer takes it.
  is_leaving boolean := new.status = 'dispatched'
    or (new.status = 'delivered' and new.method = 'collection');
  is_cancelled boolean := new.status = 'cancelled';
begin
  if is_cancelled then
    -- Waits for anyone who's sending one of its transfers right now.
    perform from public.transfers
    where order_id = new.id and status = 'requested'
    order by id
    for update;
  end if;

  if is_leaving or is_cancelled then
    perform private.lock_order_stock(new.id);
  end if;

  if is_cancelled then
    -- Transfers that have already been sent carry on, and arrive as ordinary stock.
    update public.transfers set status = 'cancelled'
    where order_id = new.id and status = 'requested';

    perform private.give_up_on_missing_items(new);
  end if;

  if is_leaving or is_cancelled then
    update public.stock_levels
    set reserved = reserved - order_items.reserved_quantity
    from public.order_items
    where order_items.order_id = new.id
      and stock_levels.variant_id = order_items.variant_id
      and stock_levels.location_id = new.sending_location_id;

    update public.order_items set reserved_quantity = 0 where order_id = new.id;
  end if;

  if is_leaving then
    -- Adding to the history takes it off the number on hand. See apply_stock_change.
    insert into public.stock_changes (variant_id, location_id, quantity, reason, note)
    select
      variant_id,
      new.sending_location_id,
      -quantity,
      case new.method when 'delivery' then 'order-dispatched' else 'order-collected' end,
      'Order ' || new.number
    from public.order_items
    where order_id = new.id;
  end if;

  perform private.record_order_change(new.id, new.status);

  return new;
end
$$;

-- The same as before, except that what arrives for an order is set aside for it straight away.
create or replace function private.move_transfer()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status = old.status then
    if new.needs_check and not old.needs_check then
      raise exception 'Only the database flags missing items.' using errcode = 'check_violation';
    end if;
    if old.needs_check and not new.needs_check then
      perform private.record_transfer_step(new.id, 'checked');
    end if;

    return new;
  end if;

  if not (
    case new.status
      when 'sent' then old.status = 'requested'
      when 'cancelled' then old.status = 'requested'
      when 'received' then old.status = 'sent'
      else false
    end
  ) then
    raise exception 'A transfer can''t go from % to %.', old.status, new.status
      using errcode = 'check_violation';
  end if;

  -- Nobody can cancel the order while its items are being set aside. One that's already cancelled is
  -- left alone, because receive_transfer doesn't lock those either.
  if new.status = 'received' and new.order_id is not null then
    perform from public.orders
    where id = new.order_id and status in ('confirmed', 'picking')
    for update;
  end if;

  perform private.lock_transfer_stock(new.id);

  if new.status in ('sent', 'cancelled') then
    update public.stock_levels
    set reserved = reserved - transfer_items.quantity
    from public.transfer_items
    where transfer_items.transfer_id = new.id
      and stock_levels.variant_id = transfer_items.variant_id
      and stock_levels.location_id = new.from_location_id;

    update public.stock_levels
    set requested = requested - transfer_items.quantity,
        in_transit = in_transit + case new.status when 'sent' then transfer_items.quantity else 0 end
    from public.transfer_items
    where transfer_items.transfer_id = new.id
      and stock_levels.variant_id = transfer_items.variant_id
      and stock_levels.location_id = new.to_location_id;
  end if;

  if new.status = 'sent' then
    -- Adding to the history takes it off the number on hand. See apply_stock_change.
    insert into public.stock_changes (variant_id, location_id, quantity, reason, note)
    select variant_id, new.from_location_id, -quantity, 'transfer-sent', 'Transfer ' || new.number
    from public.transfer_items
    where transfer_id = new.id;
  end if;

  if new.status = 'received' then
    if exists (
      select from public.transfer_items where transfer_id = new.id and received_quantity is null
    ) then
      raise exception 'Every item has to be counted.' using errcode = 'check_violation';
    end if;

    -- Anything missing stops being in transit too, but isn't added anywhere.
    update public.stock_levels
    set in_transit = in_transit - transfer_items.quantity
    from public.transfer_items
    where transfer_items.transfer_id = new.id
      and stock_levels.variant_id = transfer_items.variant_id
      and stock_levels.location_id = new.to_location_id;

    insert into public.stock_changes (variant_id, location_id, quantity, reason, note)
    select variant_id, new.to_location_id, received_quantity, 'transfer-received', 'Transfer ' || new.number
    from public.transfer_items
    where transfer_id = new.id and received_quantity > 0;

    -- If the order has been cancelled, they're ordinary stock.
    if exists (
      select from public.orders where id = new.order_id and status in ('confirmed', 'picking')
    ) then
      update public.stock_levels
      set reserved = reserved + transfer_items.received_quantity
      from public.transfer_items
      where transfer_items.transfer_id = new.id
        and stock_levels.variant_id = transfer_items.variant_id
        and stock_levels.location_id = new.to_location_id;

      update public.order_items
      set reserved_quantity = reserved_quantity + transfer_items.received_quantity
      from public.transfer_items
      where transfer_items.transfer_id = new.id
        and order_items.order_id = new.order_id
        and order_items.variant_id = transfer_items.variant_id;
    end if;
  end if;

  new.needs_check := new.status = 'received' and exists (
    select from public.transfer_items
    where transfer_id = new.id and received_quantity < quantity
  );

  perform private.record_transfer_step(new.id, new.status);

  return new;
end
$$;

-- As before, but it locks the order first. See lock_order_stock.
create or replace function public.receive_transfer(id uuid, items jsonb)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
#variable_conflict use_column
begin
  perform from public.orders
  where id = (select order_id from public.transfers where id = receive_transfer.id)
  for update;

  -- If two people receive it at once, the second waits here for the first, and is then refused.
  perform from public.transfers
  where id = receive_transfer.id and status = 'sent'
  for update;

  if not found then return false; end if;

  update public.transfer_items
  set received_quantity = item.quantity
  from jsonb_to_recordset(receive_transfer.items) as item (variant_id uuid, quantity integer)
  where transfer_id = receive_transfer.id and transfer_items.variant_id = item.variant_id;

  update public.transfers set status = 'received' where id = receive_transfer.id;

  return true;
end
$$;

-- Gives the order if it can still have missing items dealt with, or nothing if someone has changed it
-- since `version`. Nobody else can change it until this is finished. Adds one to the version.
create function private.open_order_problem(order_id uuid, version integer)
returns public.orders
language sql
security definer
set search_path = ''
as $$
  -- prepare_order adds one to the version.
  update public.orders
  set version = orders.version
  where orders.id = open_order_problem.order_id
    and orders.version = open_order_problem.version
    and orders.status in ('confirmed', 'picking')
  returning orders.*;
$$;

-- Staff at the sending location say how many of each item they can't find. All zeros means they've
-- turned up after all. Nothing is taken off the stock until the manager decides what to do.
create function private.report_missing_items(order_id uuid, version integer, items jsonb)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  placed public.orders;
  was_missing boolean;
  is_missing boolean;
begin
  placed := private.open_order_problem(report_missing_items.order_id, report_missing_items.version);
  if placed.id is null then return false; end if;

  if not exists (
    select from public.profiles
    where id = (select auth.uid())
      and (
        'manager' = any (roles)
        or ('fulfilment' = any (roles) and location_id = placed.sending_location_id)
      )
  ) then
    raise exception 'Only staff at the sending location can do this.' using errcode = 'insufficient_privilege';
  end if;

  was_missing := exists (
    select from public.order_items where order_id = placed.id and missing_quantity > 0
  );

  -- The check on this table refuses more than are set aside.
  update public.order_items
  set missing_quantity = coalesce((
    select item.quantity
    from jsonb_to_recordset(report_missing_items.items) as item (variant_id uuid, quantity integer)
    where item.variant_id = order_items.variant_id
  ), 0)
  where order_id = placed.id;

  is_missing := exists (
    select from public.order_items where order_id = placed.id and missing_quantity > 0
  );

  if is_missing then
    perform private.record_order_change(placed.id, 'items-missing');
  elsif was_missing then
    perform private.record_order_change(placed.id, 'items-found');
  end if;

  return true;
end
$$;

-- The manager picks where replacements come from. Items that staff couldn't find are taken off the
-- stock first. `supplies` is the same as in supply_order.
create function private.replace_missing_items(order_id uuid, version integer, supplies jsonb)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  placed public.orders;
begin
  if not exists (
    select from public.profiles
    where id = (select auth.uid()) and 'manager' = any (roles)
  ) then
    raise exception 'Only a manager can do this.' using errcode = 'insufficient_privilege';
  end if;

  placed := private.open_order_problem(replace_missing_items.order_id, replace_missing_items.version);
  if placed.id is null then return false; end if;

  perform private.lock_order_stock(placed.id);
  perform private.give_up_on_missing_items(placed);

  -- Never more than the order still needs, counting what's already on its way.
  if jsonb_array_length(replace_missing_items.supplies) = 0 or exists (
    select from jsonb_to_recordset(replace_missing_items.supplies) as supply (variant_id uuid, quantity integer)
    left join public.order_items
      on order_items.order_id = placed.id and order_items.variant_id = supply.variant_id
    group by supply.variant_id, order_items.quantity, order_items.reserved_quantity
    having min(supply.quantity) < 1
      or sum(supply.quantity) > coalesce(order_items.quantity - order_items.reserved_quantity, 0) - (
        select coalesce(sum(transfer_items.quantity), 0)
        from public.transfer_items
        join public.transfers on transfers.id = transfer_items.transfer_id
        where transfers.order_id = placed.id
          and transfers.status in ('requested', 'sent')
          and transfer_items.variant_id = supply.variant_id
      )
  ) then
    raise exception 'That is not what the order still needs.' using errcode = 'check_violation';
  end if;

  perform private.supply_order(placed, replace_missing_items.supplies);
  perform private.record_order_change(placed.id, 'items-replaced');

  return true;
end
$$;

revoke execute on all functions in schema private from public;

-- The app can only reach these two through the functions below, and they check who's asking.
grant usage on schema private to authenticated;
grant execute on function private.report_missing_items, private.replace_missing_items to authenticated;

-- Both give false, and change nothing, if someone else has changed the order since `version`.
create function public.report_missing_items(id uuid, version integer, items jsonb)
returns boolean
language sql
security invoker
set search_path = ''
as $$
  select private.report_missing_items(id, version, items);
$$;

create function public.replace_missing_items(id uuid, version integer, supplies jsonb)
returns boolean
language sql
security invoker
set search_path = ''
as $$
  select private.replace_missing_items(id, version, supplies);
$$;

revoke execute on function public.report_missing_items, public.replace_missing_items from public, anon;
grant execute on function public.report_missing_items, public.replace_missing_items to authenticated;

-- So sales staff can tell a customer where their order's items are. They still can't see other
-- transfers, or change any.
create policy "People who can read an order can read its transfers"
  on public.transfers for select
  to authenticated
  using (order_id is not null and exists (select from public.orders where id = order_id));
