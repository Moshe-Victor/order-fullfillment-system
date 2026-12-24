-- The people who buy. Only sales staff and the manager can see them.
create table public.customers (
  id uuid primary key default gen_random_uuid(),
  name text not null check (btrim(name) <> '' and length(name) <= 100),
  -- Kept in small letters, so the same address can't be added twice.
  email text not null unique check (email = lower(btrim(email)) and email like '%_@_%' and length(email) <= 254),
  phone text not null default '' check (length(phone) <= 30),
  -- The address is optional, because people can collect from a shop.
  address_line1 text check (btrim(address_line1) <> '' and length(address_line1) <= 100),
  address_line2 text not null default '' check (length(address_line2) <= 100),
  town text check (btrim(town) <> '' and length(town) <= 100),
  postcode text check (btrim(postcode) <> '' and length(postcode) <= 10),
  constraint whole_address_or_none check (
    num_nonnulls(address_line1, town, postcode) = 3
    or (num_nonnulls(address_line1, town, postcode) = 0 and address_line2 = '')
  )
);

comment on table public.customers is 'The people who buy, and their contact details. All of them are made up.';

create table public.orders (
  id uuid primary key,
  -- The number people use to talk about an order.
  number integer generated always as identity (start with 1001) unique,
  customer_id uuid not null references public.customers (id),
  -- Later stages add the other statuses.
  status text not null default 'draft' check (status in ('draft')),
  method text not null check (method in ('delivery', 'collection')),
  -- Where the order is packed. For a collection, it's the shop the customer collects from.
  sending_location_id uuid not null references public.locations (id),
  -- A copy, so an order can go somewhere other than the customer's own address.
  address_line1 text check (btrim(address_line1) <> '' and length(address_line1) <= 100),
  address_line2 text not null default '' check (length(address_line2) <= 100),
  town text check (btrim(town) <> '' and length(town) <= 100),
  postcode text check (btrim(postcode) <> '' and length(postcode) <= 10),
  -- Goes up by one on every save, so two people can't overwrite each other's changes.
  version integer not null default 1,
  -- The name is copied, so it still shows if the person leaves.
  created_by uuid references public.profiles (id) on delete set null,
  created_by_name text not null default '',
  created_at timestamptz not null default now(),
  constraint address_fits_method check (
    case method
      when 'delivery' then num_nonnulls(address_line1, town, postcode) = 3
      else num_nonnulls(address_line1, town, postcode) = 0 and address_line2 = ''
    end
  )
);

create index on public.orders (customer_id);
create index on public.orders (sending_location_id);
create index on public.orders (created_by);

comment on table public.orders is 'Sales orders. A draft has no prices of its own: it uses the current ones until it is confirmed.';

create table public.order_items (
  order_id uuid not null references public.orders (id),
  variant_id uuid not null references public.product_variants (id),
  quantity integer not null check (quantity between 1 and 999),
  primary key (order_id, variant_id)
);

create index on public.order_items (variant_id);

comment on table public.order_items is 'The sizes and colours in each order, and how many of each.';

-- Fills in who created an order, counts its saves, and checks that a collection is from a shop.
create function private.prepare_order()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.method = 'collection' and not exists (
    select from public.locations where id = new.sending_location_id and kind = 'shop'
  ) then
    raise exception 'A collection must be from a shop.' using errcode = 'check_violation';
  end if;

  if tg_op = 'INSERT' then
    new.created_by := (select auth.uid());
    new.created_by_name := coalesce(
      (select name from public.profiles where id = new.created_by),
      'Sample data'
    );
  else
    new.version := old.version + 1;
  end if;

  return new;
end
$$;

create trigger prepare_order
  before insert or update on public.orders
  for each row execute function private.prepare_order();

revoke execute on all functions in schema private from public;

-- Nobody can use the tables unless a rule below allows it.
alter table public.customers enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
revoke all on public.customers, public.orders, public.order_items from anon, authenticated;

-- Sales staff and the manager can look up, add and edit customers. Nobody can delete one.
grant select on public.customers to authenticated;
grant insert (id, name, email, phone, address_line1, address_line2, town, postcode)
  on public.customers to authenticated;
grant update (name, email, phone, address_line1, address_line2, town, postcode)
  on public.customers to authenticated;

create policy "Sales staff and managers can read customers"
  on public.customers for select
  to authenticated
  using (
    exists (
      select from public.profiles
      where id = (select auth.uid()) and roles && array['sales', 'manager']
    )
  );

create policy "Sales staff and managers can add customers"
  on public.customers for insert
  to authenticated
  with check (
    exists (
      select from public.profiles
      where id = (select auth.uid()) and roles && array['sales', 'manager']
    )
  );

create policy "Sales staff and managers can edit customers"
  on public.customers for update
  to authenticated
  using (
    exists (
      select from public.profiles
      where id = (select auth.uid()) and roles && array['sales', 'manager']
    )
  );

-- Sales staff and the manager can also see, create and edit draft orders. Warehouse and shop
-- staff will see orders once they can be confirmed, in a later stage. Nobody can delete an order.
grant select on public.orders, public.order_items to authenticated;
grant insert (
  id, customer_id, method, sending_location_id, address_line1, address_line2, town, postcode
) on public.orders to authenticated;
grant update (
  customer_id, method, sending_location_id, address_line1, address_line2, town, postcode
) on public.orders to authenticated;
-- Saving a draft replaces its items, which is why they can be deleted.
grant insert, delete on public.order_items to authenticated;

create policy "Sales staff and managers can read orders"
  on public.orders for select
  to authenticated
  using (
    exists (
      select from public.profiles
      where id = (select auth.uid()) and roles && array['sales', 'manager']
    )
  );

create policy "Sales staff and managers can create draft orders"
  on public.orders for insert
  to authenticated
  with check (
    status = 'draft'
    and exists (
      select from public.profiles
      where id = (select auth.uid()) and roles && array['sales', 'manager']
    )
  );

create policy "Sales staff and managers can edit draft orders"
  on public.orders for update
  to authenticated
  using (
    status = 'draft'
    and exists (
      select from public.profiles
      where id = (select auth.uid()) and roles && array['sales', 'manager']
    )
  );

-- These three look at the order, so its own rules above decide who is allowed.
create policy "People who can read an order can read its items"
  on public.order_items for select
  to authenticated
  using (exists (select from public.orders where id = order_id));

create policy "Items can be added to a draft order"
  on public.order_items for insert
  to authenticated
  with check (exists (select from public.orders where id = order_id and status = 'draft'));

create policy "Items can be removed from a draft order"
  on public.order_items for delete
  to authenticated
  using (exists (select from public.orders where id = order_id and status = 'draft'));

-- Saves a draft order and its items together, so a problem never leaves half an order.
-- A version of 0 means a new order. Otherwise it must match the saved one. Gives false, and changes
-- nothing, if someone else has saved the order since it was opened.
-- It runs with the rights of the person using the app, so the rules above still apply.
create function public.save_draft_order(
  id uuid,
  version integer,
  customer_id uuid,
  method text,
  sending_location_id uuid,
  items jsonb,
  address_line1 text default null,
  address_line2 text default '',
  town text default null,
  postcode text default null
)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
#variable_conflict use_column
begin
  if save_draft_order.version = 0 then
    insert into public.orders (
      id, customer_id, method, sending_location_id, address_line1, address_line2, town, postcode
    ) values (
      save_draft_order.id, save_draft_order.customer_id, save_draft_order.method,
      save_draft_order.sending_location_id, save_draft_order.address_line1,
      save_draft_order.address_line2, save_draft_order.town, save_draft_order.postcode
    );
  else
    update public.orders
    set customer_id = save_draft_order.customer_id,
        method = save_draft_order.method,
        sending_location_id = save_draft_order.sending_location_id,
        address_line1 = save_draft_order.address_line1,
        address_line2 = save_draft_order.address_line2,
        town = save_draft_order.town,
        postcode = save_draft_order.postcode
    where id = save_draft_order.id
      and version = save_draft_order.version
      and status = 'draft';

    if not found then return false; end if;

    delete from public.order_items where order_id = save_draft_order.id;
  end if;

  insert into public.order_items (order_id, variant_id, quantity)
  select save_draft_order.id, item.variant_id, item.quantity
  from jsonb_to_recordset(save_draft_order.items) as item (variant_id uuid, quantity integer);

  return true;
end
$$;

revoke execute on function public.save_draft_order from public, anon;
grant execute on function public.save_draft_order to authenticated;

-- 40 made-up customers. The emails and phone numbers are ones set aside for examples, and the
-- postcodes end in letters that real ones never use.
insert into public.customers (name, email, phone, address_line1, address_line2, town, postcode)
select
  name,
  replace(replace(lower(name), '''', ''), ' ', '.') || '@example.com',
  '07700 900' || lpad((100 + row_number() over ())::text, 3, '0'),
  line1, line2, town, postcode
from (values
  ('Amelia Wright', '1 Mill Lane', '', 'Leeds', 'LS1 1CV'),
  ('Oliver Bennett', null, '', null, null),
  ('Farah Malik', 'Flat 3', '35 Orchard Close', 'Edinburgh', 'EH3 6OI'),
  ('George Hughes', '52 Victoria Street', '', 'Bristol', 'BS4 4MC'),
  ('Chloe Evans', '69 Church View', '', 'Norwich', 'NR5 2VK'),
  ('Kwame Mensah', '86 Park Avenue', '', 'Exeter', 'EX6 9CV'),
  ('Isla Murray', '13 Elm Grove', '', 'York', 'YO7 7KM'),
  ('Harry Foster', 'Flat 8', '30 Mill Lane', 'Sheffield', 'S8 5OI'),
  ('Aisha Khan', '47 Station Road', '', 'Leeds', 'LS9 3MC'),
  ('Jack Thompson', '64 Orchard Close', '', 'Cardiff', 'CF1 1VK'),
  ('Megan Price', '81 Victoria Street', '', 'Edinburgh', 'EH2 8CV'),
  ('Daniel Okafor', '8 Church View', '', 'Bristol', 'BS3 6KM'),
  ('Sophie Turner', null, '', null, null),
  ('Liam O''Connor', '42 Elm Grove', '', 'Exeter', 'EX5 2MC'),
  ('Hannah Cole', '59 Mill Lane', '', 'York', 'YO6 9VK'),
  ('Ravi Patel', '76 Station Road', '', 'Sheffield', 'S7 7CV'),
  ('Emily Watson', '3 Orchard Close', '', 'Leeds', 'LS8 5KM'),
  ('Tomasz Nowak', 'Flat 9', '20 Victoria Street', 'Cardiff', 'CF9 3OI'),
  ('Grace Adeyemi', '37 Church View', '', 'Edinburgh', 'EH1 1MC'),
  ('Callum Reid', '54 Park Avenue', '', 'Bristol', 'BS2 8VK'),
  ('Zara Hussain', '71 Elm Grove', '', 'Norwich', 'NR3 6CV'),
  ('Ben Carter', '88 Mill Lane', '', 'Exeter', 'EX4 4KM'),
  ('Lucy Marsh', 'Flat 5', '15 Station Road', 'York', 'YO5 2OI'),
  ('Mei Chen', '32 Orchard Close', '', 'Sheffield', 'S6 9MC'),
  ('Rhys Morgan', '49 Victoria Street', '', 'Leeds', 'LS7 7VK'),
  ('Olivia Barnes', '66 Church View', '', 'Cardiff', 'CF8 5CV'),
  ('Samuel Green', null, '', null, null),
  ('Nadia Rahman', 'Flat 1', '10 Elm Grove', 'Bristol', 'BS1 1OI'),
  ('Ella Robinson', '27 Mill Lane', '', 'Norwich', 'NR2 8MC'),
  ('Finn Gallagher', '44 Station Road', '', 'Exeter', 'EX3 6VK'),
  ('Leah Goldberg', '61 Orchard Close', '', 'York', 'YO4 4CV'),
  ('Marcus Clarke', '78 Victoria Street', '', 'Sheffield', 'S5 2KM'),
  ('Poppy Shaw', 'Flat 6', '5 Church View', 'Leeds', 'LS6 9OI'),
  ('Arjun Mehta', null, '', null, null),
  ('Ruby Collins', '39 Elm Grove', '', 'Edinburgh', 'EH8 5VK'),
  ('Ewan Fraser', '56 Mill Lane', '', 'Bristol', 'BS9 3CV'),
  ('Anya Petrova', '73 Station Road', '', 'Norwich', 'NR1 1KM'),
  ('Joseph Knight', 'Flat 2', '90 Orchard Close', 'Exeter', 'EX2 8OI'),
  ('Maisie Dunn', '17 Victoria Street', '', 'York', 'YO3 6MC'),
  ('Yusuf Demir', '34 Church View', '', 'Sheffield', 'S4 4VK')
) as sample_customers (name, line1, line2, town, postcode);

-- A few made-up draft orders, oldest first.
with sample_orders (email, method, location, age, items) as (
  values
    ('amelia.wright@example.com', 'delivery', 'Main Warehouse', interval '6 days', '{"TSH-001-BLU-M": 2, "JEA-075-BLK-34": 1}'::jsonb),
    ('oliver.bennett@example.com', 'collection', 'High Street Shop', interval '5 days', '{"JAC-059-BLK-M": 1}'),
    ('farah.malik@example.com', 'delivery', 'Main Warehouse', interval '4 days', '{"DRE-110-PNK-XS": 1, "SCA-152-BLK-ONE": 1, "SOC-181-WHT-ONE": 3}'),
    ('george.hughes@example.com', 'collection', 'Riverside Shop', interval '3 days', '{"KNI-036-GRN-S": 1, "BEL-171-BRN-L": 1}'),
    ('chloe.evans@example.com', 'delivery', 'High Street Shop', interval '2 days', '{"BAG-158-PNK-ONE": 1}'),
    ('kwame.mensah@example.com', 'delivery', 'Main Warehouse', interval '1 day', '{"HOO-053-GRY-M": 2, "JEA-083-GRY-36": 2, "SOC-181-WHT-ONE": 5}')
),
new_orders as (
  insert into public.orders (
    id, customer_id, method, sending_location_id, address_line1, address_line2, town, postcode, created_at
  )
  select
    gen_random_uuid(), customers.id, method, locations.id,
    case method when 'delivery' then customers.address_line1 end,
    case method when 'delivery' then customers.address_line2 else '' end,
    case method when 'delivery' then customers.town end,
    case method when 'delivery' then customers.postcode end,
    now() - age
  from sample_orders
  join public.customers using (email)
  join public.locations on locations.name = sample_orders.location
  order by age desc
  returning id, customer_id
)
insert into public.order_items (order_id, variant_id, quantity)
select new_orders.id, product_variants.id, item.value::integer
from new_orders
join public.customers on customers.id = new_orders.customer_id
join sample_orders using (email)
cross join jsonb_each_text(items) as item
join public.product_variants on product_variants.code = item.key;
