# Shared domain

Business rules that several modules use, in plain TypeScript. Files here only import this folder.

- `money.ts`: shows amounts in pounds and reads what people type. Amounts are kept in whole pence
- `errors/`: the types of business error, such as `ValidationError` and `NotFoundError`
- `validators/`: small checks, such as whether an id is a valid UUID
