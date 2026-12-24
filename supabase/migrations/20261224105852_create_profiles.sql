-- The people who use the app. Supabase keeps their email and password in its own
-- auth.users table. This table adds their name and what they are allowed to do.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null check (btrim(name) <> ''),
  -- One person can have several roles, but always at least one.
  roles text[] not null check (
    cardinality(roles) > 0
    and array_position(roles, null) is null
    and roles <@ array['sales', 'fulfilment', 'manager', 'admin']
  )
);

comment on table public.profiles is 'Each person''s name and roles. "fulfilment" means warehouse and shop staff.';

-- Nobody can use the table unless a rule below allows it.
alter table public.profiles enable row level security;
revoke all on public.profiles from anon, authenticated;

-- People can read their own row. Nobody can change roles through the app yet.
grant select on public.profiles to authenticated;

create policy "People can read their own profile"
  on public.profiles for select
  to authenticated
  using (id = (select auth.uid()));

-- Now that people sign in, visitors can no longer read the locations.
-- An account without a profile has no role, so it can't read them either.
drop policy "Anyone can read locations" on public.locations;
revoke select on public.locations from anon;

create policy "People with a role can read locations"
  on public.locations for select
  to authenticated
  using (exists (select from public.profiles where id = (select auth.uid())));
