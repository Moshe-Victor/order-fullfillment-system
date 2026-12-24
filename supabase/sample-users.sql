-- Adds one made-up user for each role. Running it again gives all four a new password.
--
-- No password is kept in this file, because the repository is public. Set one first,
-- in the same session:
--   set sample.password = 'your password here';
do $$
declare
  sample_password text := current_setting('sample.password', true);
  person record;
  person_id uuid;
begin
  if coalesce(length(sample_password), 0) < 12 then
    raise exception 'Set sample.password to at least 12 characters first.';
  end if;

  for person in
    select * from (values
      ('sales@example.com', 'Priya Shah', 'sales', null),
      -- Warehouse and shop staff belong to one location.
      ('warehouse@example.com', 'Tom Baker', 'fulfilment', 'Main Warehouse'),
      ('manager@example.com', 'Grace Lewis', 'manager', null),
      ('admin@example.com', 'Daniel Reed', 'admin', null)
    ) as people (email, name, role, location)
  loop
    select id into person_id from auth.users where email = person.email;

    if person_id is null then
      person_id := gen_random_uuid();

      -- Supabase's sign-in service needs the empty values below to be '' and not null.
      insert into auth.users (
        id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
        raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
        confirmation_token, recovery_token, email_change, email_change_token_new
      ) values (
        person_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
        person.email, extensions.crypt(sample_password, extensions.gen_salt('bf')), now(),
        '{"provider": "email", "providers": ["email"]}', '{}', now(), now(),
        '', '', '', ''
      );

      insert into auth.identities (
        id, user_id, provider_id, provider, identity_data, created_at, updated_at
      ) values (
        gen_random_uuid(), person_id, person_id::text, 'email',
        jsonb_build_object('sub', person_id, 'email', person.email, 'email_verified', true),
        now(), now()
      );
    else
      update auth.users
      set encrypted_password = extensions.crypt(sample_password, extensions.gen_salt('bf')),
          updated_at = now()
      where id = person_id;
    end if;

    insert into public.profiles (id, name, roles, location_id)
    values (
      person_id, person.name, array[person.role],
      (select id from public.locations where name = person.location)
    )
    on conflict (id) do update
    set name = excluded.name, roles = excluded.roles, location_id = excluded.location_id;
  end loop;
end
$$;
