-- How many of each size and colour every location has.
create table public.stock_levels (
  variant_id uuid not null references public.product_variants (id),
  location_id uuid not null references public.locations (id),
  on_hand integer not null default 0 constraint stock_never_below_zero check (on_hand >= 0),
  primary key (variant_id, location_id)
);

create index on public.stock_levels (location_id);

comment on table public.stock_levels is 'How many of each size and colour are physically in each location.';

-- Every change to a stock number: how many, why, who and when.
create table public.stock_changes (
  id uuid primary key default gen_random_uuid(),
  variant_id uuid not null,
  location_id uuid not null,
  -- 5 means five were added. -2 means two were taken off.
  quantity integer not null check (quantity <> 0 and quantity between -10000 and 10000),
  -- The database fills in this number and the name below. See apply_stock_change.
  on_hand_after integer not null default 0 check (on_hand_after >= 0),
  reason text not null,
  note text not null default '' check (length(note) <= 200),
  -- The name is copied, so the history still makes sense if the person leaves.
  changed_by uuid references public.profiles (id) on delete set null,
  changed_by_name text not null default '',
  changed_at timestamptz not null default now(),
  foreign key (variant_id, location_id) references public.stock_levels (variant_id, location_id),
  -- Some reasons only make sense one way: damaged items are never added.
  constraint reason_fits_quantity check (
    case reason
      when 'starting-stock' then quantity > 0
      when 'stock-arrived' then quantity > 0
      when 'sold-in-shop' then quantity < 0
      when 'damaged' then quantity < 0
      when 'miscounted' then true
      else false
    end
  )
);

create index on public.stock_changes (variant_id, changed_at desc);
create index on public.stock_changes (changed_by);

comment on table public.stock_changes is 'The stock history. Adding a row here is the only way the app can change a stock number.';

-- These functions work behind the scenes, where the app can't call them directly.
create schema private;

-- Adding to the history changes the stock number in the same step, so the two always agree.
-- If two people change the same number at once, the second waits for the first.
create function private.apply_stock_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.stock_levels
  set on_hand = on_hand + new.quantity
  where variant_id = new.variant_id and location_id = new.location_id
  returning on_hand into new.on_hand_after;

  new.changed_by := (select auth.uid());
  new.changed_by_name := coalesce(
    (select name from public.profiles where id = new.changed_by),
    'Sample data'
  );

  return new;
end
$$;

create trigger apply_stock_change
  before insert on public.stock_changes
  for each row execute function private.apply_stock_change();

-- A new size or colour starts at zero in every location.
create function private.start_stock_at_zero()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.stock_levels (variant_id, location_id)
  select new.id, id from public.locations;

  return null;
end
$$;

create trigger start_stock_at_zero
  after insert on public.product_variants
  for each row execute function private.start_stock_at_zero();

revoke execute on all functions in schema private from public;

-- Nobody can use the tables unless a rule below allows it.
alter table public.stock_levels enable row level security;
alter table public.stock_changes enable row level security;
revoke all on public.stock_levels, public.stock_changes from anon, authenticated;

-- Everyone with a role can look stock up.
grant select on public.stock_levels, public.stock_changes to authenticated;

create policy "People with a role can read stock levels"
  on public.stock_levels for select
  to authenticated
  using (exists (select from public.profiles where id = (select auth.uid())));

create policy "People with a role can read the stock history"
  on public.stock_changes for select
  to authenticated
  using (exists (select from public.profiles where id = (select auth.uid())));

-- Only a manager can adjust stock. The database fills in who, when and the new number itself.
-- Nobody can edit or delete the history.
grant insert (variant_id, location_id, quantity, reason, note)
  on public.stock_changes to authenticated;

create policy "Managers can adjust stock"
  on public.stock_changes for insert
  to authenticated
  with check (
    reason <> 'starting-stock'
    and exists (
      select from public.profiles
      where id = (select auth.uid()) and 'manager' = any (roles)
    )
  );

-- Only a manager can add products.
grant insert on public.products, public.product_variants to authenticated;

create policy "Managers can add products"
  on public.products for insert
  to authenticated
  with check (
    exists (
      select from public.profiles
      where id = (select auth.uid()) and 'manager' = any (roles)
    )
  );

create policy "Managers can add product variants"
  on public.product_variants for insert
  to authenticated
  with check (
    exists (
      select from public.profiles
      where id = (select auth.uid()) and 'manager' = any (roles)
    )
  );

-- Saves a product and its sizes and colours together, so a problem never leaves half a product.
-- It runs with the rights of the person using the app, so the rules above still apply.
create function public.add_product(
  id uuid,
  name text,
  category text,
  price_pence integer,
  variants jsonb
)
returns void
language sql
security invoker
set search_path = ''
as $$
  insert into public.products (id, name, category, price_pence)
  values (add_product.id, add_product.name, add_product.category, add_product.price_pence);

  insert into public.product_variants (id, product_id, code, size, colour)
  select variant.id, add_product.id, variant.code, variant.size, variant.colour
  from jsonb_to_recordset(add_product.variants)
    as variant (id uuid, code text, size text, colour text);
$$;

revoke execute on function public.add_product from public, anon;
grant execute on function public.add_product to authenticated;

-- The products already in the database start at zero too.
insert into public.stock_levels (variant_id, location_id)
select product_variants.id, locations.id
from public.product_variants
cross join public.locations;

-- Made-up starting stock: 8 to 59 of each in the warehouse, and 0 to 11 in each shop.
-- The numbers look random but come from each code, so every copy of the database gets the same ones.
insert into public.stock_changes (variant_id, location_id, quantity, reason)
select variant_id, location_id, quantity, 'starting-stock'
from (
  select
    product_variants.id as variant_id,
    locations.id as location_id,
    case locations.kind
      when 'warehouse' then 8 + number % 52
      else number % 12
    end as quantity
  from public.product_variants
  cross join public.locations
  cross join lateral (
    select ('x' || left(md5(product_variants.code || locations.name), 6))::bit(24)::integer as number
  ) as from_code
) as sample_stock
where quantity > 0;
