# Orders

Sales orders and their progress: Draft, Confirmed, Picking, Packed, Dispatched and Delivered.

Built so far: creating and editing drafts, with the total and VAT (`domain/order-totals.ts`). A draft stores no prices, so it always uses today's. Confirming an order, which fixes its prices and reserves stock, comes in the next stage.

If two people edit the same order, the second to save is told to open it again, so nobody's changes are lost.

- `domain/`: the business rules
- `application/`: the actions people can take
- `adapters/`: reads and writes the database
- `ui/`: this feature's screen parts
