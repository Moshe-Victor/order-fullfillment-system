# Users

The people who use the app, and what each of them is allowed to do.

Built so far: signing in and out, and which pages each role can open and what it can do there (`domain/roles.ts`). Warehouse and shop staff also belong to one location, and only handle its orders. Adding users comes in a later stage.

- `domain/`: the business rules
- `application/`: the actions people can take
- `adapters/`: reads and writes the database
- `ui/`: this feature's screen parts
