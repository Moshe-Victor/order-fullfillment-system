# Users

The people who use the app, and what each of them is allowed to do.

It covers signing in and out, which pages each role can open and what it can do there (`domain/roles.ts`), and how an admin adds users and changes their roles. Warehouse and shop staff also belong to one location, and only handle its orders.

The database does the adding and changing itself (`manage_users` in `supabase/migrations`), and checks that an admin is asking. That way the app never needs a secret key.

- `domain/`: the business rules
- `application/`: the actions people can take
- `adapters/`: reads and writes the database
- `ui/`: this feature's screen parts
