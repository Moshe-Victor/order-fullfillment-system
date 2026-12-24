# Shared domain

Business rules that several modules use, in plain TypeScript. Files here only import this folder.

- `money.ts`: shows amounts in pounds and reads what people type. Amounts are kept in whole pence
- `sizes.ts`: every clothing size, smallest first
- `compare-items.ts`: puts items in order, by product, colour, then size
- `calendar-day.ts`: works out which day it is in the UK
- `search.ts`: finds the items that match the words someone types
- `services/`: what the app needs from outside, such as new ids and the time
- `errors/`: the types of business error, such as `ValidationError` and `NotFoundError`
- `validators/`: small checks, such as whether an id is a valid UUID
