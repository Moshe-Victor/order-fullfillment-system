-- Lets an admin add users and set their roles. Every function here checks who's asking, because
-- anyone who's signed in could call it without using the Users page.

create function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select from public.profiles
    where id = (select auth.uid()) and 'admin' = any (roles)
  );
$$;

-- Everyone who can use the app. Their emails come from Supabase's own table of accounts, which the
-- app can't read directly.
create function private.list_users()
returns table (id uuid, name text, email text, roles text[], location_id uuid)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'Only an admin can do this.' using errcode = 'insufficient_privilege';
  end if;

  return query
    select profiles.id, profiles.name, users.email::text, profiles.roles, profiles.location_id
    from public.profiles
    join auth.users on users.id = profiles.id;
end
$$;

-- Creates the account someone signs in with, and their name and roles, in one go. Only a scrambled
-- copy of the password is kept, made the same way as Supabase's sign-in service does it.
create function private.add_user(
  id uuid,
  email text,
  password text,
  name text,
  roles text[],
  location_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'Only an admin can do this.' using errcode = 'insufficient_privilege';
  end if;

  -- The sign-in service ignores everything after 72 bytes.
  if add_user.password is null
    or char_length(add_user.password) < 12
    or octet_length(add_user.password) > 72
  then
    raise exception 'The password must have 12 to 72 characters.' using errcode = 'check_violation';
  end if;
  if add_user.email is null or add_user.email !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' then
    raise exception 'The email address is not valid.' using errcode = 'check_violation';
  end if;

  -- Supabase's sign-in service needs the empty values below to be '' and not null.
  insert into auth.users (
    id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change, email_change_token_new
  ) values (
    add_user.id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
    lower(add_user.email),
    extensions.crypt(add_user.password, extensions.gen_salt('bf', 10)), now(),
    '{"provider": "email", "providers": ["email"]}', '{}', now(), now(),
    '', '', '', ''
  );

  insert into auth.identities (
    id, user_id, provider_id, provider, identity_data, created_at, updated_at
  ) values (
    gen_random_uuid(), add_user.id, add_user.id::text, 'email',
    jsonb_build_object('sub', add_user.id, 'email', lower(add_user.email), 'email_verified', true),
    now(), now()
  );

  -- The checks on this table refuse unknown roles, and shop staff without a location.
  insert into public.profiles (id, name, roles, location_id)
  values (add_user.id, add_user.name, add_user.roles, add_user.location_id);
end
$$;

-- Changes someone's name, roles and location. Gives false if there's no such user.
create function private.change_user(id uuid, name text, roles text[], location_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- One change at a time. Otherwise two admins could remove each other at the same moment, and
  -- leave nobody who can add users.
  lock table public.profiles in share row exclusive mode;

  if not private.is_admin() then
    raise exception 'Only an admin can do this.' using errcode = 'insufficient_privilege';
  end if;
  if change_user.id = (select auth.uid())
    and not coalesce('admin' = any (change_user.roles), false)
  then
    raise exception 'You can''t remove your own admin role.' using errcode = 'check_violation';
  end if;

  update public.profiles
  set name = change_user.name, roles = change_user.roles, location_id = change_user.location_id
  where profiles.id = change_user.id;

  return found;
end
$$;

revoke execute on all functions in schema private from public;

-- The app can only reach these through the functions below.
grant execute on function private.list_users, private.add_user, private.change_user to authenticated;

create function public.list_users()
returns table (id uuid, name text, email text, roles text[], location_id uuid)
language sql
stable
security invoker
set search_path = ''
as $$
  select * from private.list_users();
$$;

create function public.add_user(
  id uuid,
  email text,
  password text,
  name text,
  roles text[],
  location_id uuid default null
)
returns void
language sql
security invoker
set search_path = ''
as $$
  select private.add_user(id, email, password, name, roles, location_id);
$$;

create function public.change_user(id uuid, name text, roles text[], location_id uuid default null)
returns boolean
language sql
security invoker
set search_path = ''
as $$
  select private.change_user(id, name, roles, location_id);
$$;

revoke execute on function public.list_users, public.add_user, public.change_user from public, anon;
grant execute on function public.list_users, public.add_user, public.change_user to authenticated;
