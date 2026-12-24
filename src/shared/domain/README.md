# Shared domain

Business rules that several modules use, in plain TypeScript. Files here only import this folder.

- `errors/`: the types of business error, such as `ValidationError` and `AuthenticationError`
- `validators/`: small checks, such as whether an id is a valid UUID
