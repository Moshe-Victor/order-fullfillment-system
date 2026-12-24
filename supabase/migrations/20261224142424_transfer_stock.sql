-- Three more numbers for every size and colour in every location.
alter table public.stock_levels
  add column requested integer not null default 0 check (requested >= 0),
  add column in_transit integer not null default 0 check (in_transit >= 0),
  add column low_stock_level integer not null default 0 check (low_stock_level between 0 and 10000);

comment on column public.stock_levels.reserved is 'How many are promised to confirmed orders or requested transfers. They are still physically there.';
comment on column public.stock_levels.requested is 'How many this location has asked for, that have not been sent yet.';
comment on column public.stock_levels.in_transit is 'How many are on their way to this location. They are not in any location''s number on hand.';
comment on column public.stock_levels.low_stock_level is 'It counts as low stock when the available number falls to this.';

-- The plan's starting levels. A manager can change each one.
create function private.first_low_stock_level(kind text)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case kind when 'warehouse' then 10 else 3 end;
$$;

update public.stock_levels
set low_stock_level = private.first_low_stock_level(locations.kind)
from public.locations
where locations.id = stock_levels.location_id;

create or replace function private.start_stock_at_zero()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.stock_levels (variant_id, location_id, low_stock_level)
  select new.id, id, private.first_low_stock_level(kind) from public.locations;

  return null;
end
$$;

-- Only a manager can change a low-stock level. The other numbers still can't be changed directly.
grant update (low_stock_level) on public.stock_levels to authenticated;

create policy "Managers can change low-stock levels"
  on public.stock_levels for update
  to authenticated
  using (
    exists (
      select from public.profiles
      where id = (select auth.uid()) and 'manager' = any (roles)
    )
  );

-- Two more reasons for the stock history. The database adds these itself when a transfer moves.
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
      else false
    end
  );

create table public.transfers (
  id uuid primary key,
  -- The number people use to talk about a transfer.
  number integer generated always as identity unique,
  from_location_id uuid not null references public.locations (id),
  to_location_id uuid not null references public.locations (id),
  reason text not null check (reason in ('shop-running-low', 'customer-collection', 'complete-an-order')),
  status text not null default 'requested' check (status in ('requested', 'sent', 'received', 'cancelled')),
  -- Fewer arrived than were sent, and the manager hasn't looked into it yet.
  needs_check boolean not null default false,
  constraint between_two_locations check (from_location_id <> to_location_id),
  constraint only_received_needs_check check (status = 'received' or not needs_check)
);

create index on public.transfers (from_location_id);
create index on public.transfers (to_location_id);

comment on table public.transfers is 'Stock moving from one location to another.';

create table public.transfer_items (
  transfer_id uuid not null references public.transfers (id),
  variant_id uuid not null references public.product_variants (id),
  quantity integer not null check (quantity between 1 and 999),
  -- What staff counted when it arrived. Empty until then.
  received_quantity integer check (received_quantity between 0 and quantity),
  primary key (transfer_id, variant_id)
);

create index on public.transfer_items (variant_id);

comment on table public.transfer_items is 'The sizes and colours in each transfer, how many were asked for, and how many arrived.';

-- A transfer's history. "checked" means the manager has looked into missing items.
create table public.transfer_steps (
  transfer_id uuid not null references public.transfers (id),
  step text not null check (step in ('requested', 'sent', 'received', 'cancelled', 'checked')),
  -- The name is copied, so it still shows if the person leaves.
  done_by uuid references public.profiles (id) on delete set null,
  done_by_name text not null,
  done_at timestamptz not null default now(),
  primary key (transfer_id, step)
);

create index on public.transfer_steps (done_by);

comment on table public.transfer_steps is 'Who did each step of a transfer, and when. The database adds the rows itself.';

create function private.record_transfer_step(transfer_id uuid, step text)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.transfer_steps (transfer_id, step, done_by, done_by_name)
  values (
    record_transfer_step.transfer_id,
    record_transfer_step.step,
    (select auth.uid()),
    coalesce((select name from public.profiles where id = (select auth.uid())), 'Sample data')
  );
$$;

create function private.record_transfer_request()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.record_transfer_step(new.id, 'requested');

  return null;
end
$$;

create trigger record_transfer_request
  after insert on public.transfers
  for each row execute function private.record_transfer_request();

-- Makes anyone else who needs these stock numbers wait until this change is finished. Always in the
-- same order, so two transfers going opposite ways can't each wait for the other.
create function private.lock_transfer_stock(transfer_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform from public.stock_levels
  join public.transfer_items on transfer_items.variant_id = stock_levels.variant_id
  join public.transfers on transfers.id = transfer_items.transfer_id
  where transfers.id = lock_transfer_stock.transfer_id
    and stock_levels.location_id in (transfers.from_location_id, transfers.to_location_id)
  order by stock_levels.variant_id, stock_levels.location_id
  for update of stock_levels;
end
$$;

-- Asking for items sets them aside where they'll leave from. It's all or nothing: if there aren't
-- enough of one item, the whole request is refused.
create function private.reserve_transfer_items()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  transfer record;
begin
  for transfer in
    select * from public.transfers
    where id in (select transfer_id from new_items)
    order by id
    -- Nobody can send or cancel it while its items are being added.
    for share
  loop
    if transfer.status <> 'requested' then
      raise exception 'Only a requested transfer can be given items.' using errcode = 'check_violation';
    end if;

    perform private.lock_transfer_stock(transfer.id);

    -- The check on this table refuses it if that's more than are available.
    update public.stock_levels
    set reserved = reserved + new_items.quantity
    from new_items
    where new_items.transfer_id = transfer.id
      and stock_levels.variant_id = new_items.variant_id
      and stock_levels.location_id = transfer.from_location_id;

    update public.stock_levels
    set requested = requested + new_items.quantity
    from new_items
    where new_items.transfer_id = transfer.id
      and stock_levels.variant_id = new_items.variant_id
      and stock_levels.location_id = transfer.to_location_id;
  end loop;

  return null;
end
$$;

create trigger reserve_transfer_items
  after insert on public.transfer_items
  referencing new table as new_items
  for each statement execute function private.reserve_transfer_items();

-- What arrived can only be filled in while the transfer is on its way.
create function private.check_transfer_count()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform from public.transfers
  where id = new.transfer_id and status = 'sent'
  for share;

  if not found then
    raise exception 'Only a transfer that is on its way can be counted.' using errcode = 'check_violation';
  end if;

  return new;
end
$$;

create trigger check_transfer_count
  before update on public.transfer_items
  for each row execute function private.check_transfer_count();

-- Everything that a step does. It's all or nothing, and transfers only move one step at a time.
create function private.move_transfer()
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
  end if;

  new.needs_check := new.status = 'received' and exists (
    select from public.transfer_items
    where transfer_id = new.id and received_quantity < quantity
  );

  perform private.record_transfer_step(new.id, new.status);

  return new;
end
$$;

create trigger move_transfer
  before update on public.transfers
  for each row execute function private.move_transfer();

revoke execute on all functions in schema private from public;

-- Nobody can use the tables unless a rule below allows it.
alter table public.transfers enable row level security;
alter table public.transfer_items enable row level security;
alter table public.transfer_steps enable row level security;
revoke all on public.transfers, public.transfer_items, public.transfer_steps from anon, authenticated;

-- Warehouse and shop staff and the manager can see every transfer. Nobody can delete one.
grant select on public.transfers, public.transfer_items, public.transfer_steps to authenticated;
grant insert (id, from_location_id, to_location_id, reason) on public.transfers to authenticated;
grant insert (transfer_id, variant_id, quantity) on public.transfer_items to authenticated;
grant update (status, needs_check) on public.transfers to authenticated;
grant update (received_quantity) on public.transfer_items to authenticated;

create policy "Staff and managers can read transfers"
  on public.transfers for select
  to authenticated
  using (
    exists (
      select from public.profiles
      where id = (select auth.uid()) and roles && array['fulfilment', 'manager']
    )
  );

create policy "People who can read a transfer can read its items"
  on public.transfer_items for select
  to authenticated
  using (exists (select from public.transfers where id = transfer_id));

create policy "People who can read a transfer can read its history"
  on public.transfer_steps for select
  to authenticated
  using (exists (select from public.transfers where id = transfer_id));

-- Staff belong to one location, so they only ask for transfers to it or from it.
create policy "Staff can request transfers to or from their own location"
  on public.transfers for insert
  to authenticated
  with check (
    exists (
      select from public.profiles
      where id = (select auth.uid())
        and (
          'manager' = any (roles)
          or ('fulfilment' = any (roles) and location_id in (from_location_id, to_location_id))
        )
    )
  );

create policy "Staff can add items to their own location's requests"
  on public.transfer_items for insert
  to authenticated
  with check (
    exists (
      select from public.transfers
      join public.profiles on profiles.id = (select auth.uid())
      where transfers.id = transfer_id
        and transfers.status = 'requested'
        and (
          'manager' = any (profiles.roles)
          or (
            'fulfilment' = any (profiles.roles)
            and profiles.location_id in (transfers.from_location_id, transfers.to_location_id)
          )
        )
    )
  );

-- These say who can do each step. move_transfer above says which steps make sense.
create policy "Staff can send transfers from their own location"
  on public.transfers for update
  to authenticated
  using (
    status = 'requested'
    and exists (
      select from public.profiles
      where id = (select auth.uid())
        and (
          'manager' = any (roles)
          or ('fulfilment' = any (roles) and location_id = from_location_id)
        )
    )
  )
  with check (
    status = 'sent'
    and exists (
      select from public.profiles
      where id = (select auth.uid())
        and (
          'manager' = any (roles)
          or ('fulfilment' = any (roles) and location_id = from_location_id)
        )
    )
  );

create policy "Staff can cancel their own location's requests"
  on public.transfers for update
  to authenticated
  using (
    status = 'requested'
    and exists (
      select from public.profiles
      where id = (select auth.uid())
        and (
          'manager' = any (roles)
          or ('fulfilment' = any (roles) and location_id in (from_location_id, to_location_id))
        )
    )
  )
  with check (
    status = 'cancelled'
    and exists (
      select from public.profiles
      where id = (select auth.uid())
        and (
          'manager' = any (roles)
          or ('fulfilment' = any (roles) and location_id in (from_location_id, to_location_id))
        )
    )
  );

create policy "Staff can receive transfers into their own location"
  on public.transfers for update
  to authenticated
  using (
    status = 'sent'
    and exists (
      select from public.profiles
      where id = (select auth.uid())
        and (
          'manager' = any (roles)
          or ('fulfilment' = any (roles) and location_id = to_location_id)
        )
    )
  )
  with check (
    status = 'received'
    and exists (
      select from public.profiles
      where id = (select auth.uid())
        and (
          'manager' = any (roles)
          or ('fulfilment' = any (roles) and location_id = to_location_id)
        )
    )
  );

create policy "Staff can count what arrives at their own location"
  on public.transfer_items for update
  to authenticated
  using (
    exists (
      select from public.transfers
      join public.profiles on profiles.id = (select auth.uid())
      where transfers.id = transfer_id
        and transfers.status = 'sent'
        and (
          'manager' = any (profiles.roles)
          or ('fulfilment' = any (profiles.roles) and profiles.location_id = transfers.to_location_id)
        )
    )
  );

create policy "Managers can say they've checked missing items"
  on public.transfers for update
  to authenticated
  using (
    needs_check
    and exists (
      select from public.profiles
      where id = (select auth.uid()) and 'manager' = any (roles)
    )
  )
  with check (
    status = 'received'
    and exists (
      select from public.profiles
      where id = (select auth.uid()) and 'manager' = any (roles)
    )
  );

-- Saves a transfer and its items together, so a problem never leaves half a request.
-- It runs with the rights of the person using the app, so the rules above still apply.
create function public.request_transfer(
  id uuid,
  from_location_id uuid,
  to_location_id uuid,
  reason text,
  items jsonb
)
returns void
language sql
security invoker
set search_path = ''
as $$
  insert into public.transfers (id, from_location_id, to_location_id, reason)
  values (
    request_transfer.id, request_transfer.from_location_id, request_transfer.to_location_id,
    request_transfer.reason
  );

  insert into public.transfer_items (transfer_id, variant_id, quantity)
  select request_transfer.id, item.variant_id, item.quantity
  from jsonb_to_recordset(request_transfer.items) as item (variant_id uuid, quantity integer);
$$;

-- Saves what staff counted and marks the transfer as received, together. Gives false, and changes
-- nothing, if it isn't on its way any more or belongs to another location.
create function public.receive_transfer(id uuid, items jsonb)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
#variable_conflict use_column
begin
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

revoke execute on function public.request_transfer, public.receive_transfer from public, anon;
grant execute on function public.request_transfer, public.receive_transfer to authenticated;
