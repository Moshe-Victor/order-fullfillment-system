-- The places that hold stock.
create table public.locations (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (btrim(name) <> ''),
  kind text not null check (kind in ('warehouse', 'shop'))
);

comment on table public.locations is 'The places that hold stock: warehouses and shops.';

-- Nobody can use the table unless a rule below allows it.
alter table public.locations enable row level security;
revoke all on public.locations from anon, authenticated;

-- The app can read locations but not change them.
-- There is no sign-in yet, so this includes visitors (anon).
grant select on public.locations to anon, authenticated;

create policy "Anyone can read locations"
  on public.locations for select
  to anon, authenticated
  using (true);

-- Your three locations. The names are made up.
insert into public.locations (name, kind) values
  ('Main Warehouse', 'warehouse'),
  ('High Street Shop', 'shop'),
  ('Riverside Shop', 'shop');
