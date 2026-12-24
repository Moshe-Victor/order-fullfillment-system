# Orders

Sales orders and their progress: Draft, Confirmed, Picking, Packed, Dispatched and Delivered.

Built so far: creating and editing drafts, with the total and VAT (`domain/order-totals.ts`), and confirming them (`domain/order-confirmation.ts`). A draft stores no prices, so it always uses today's.

Confirming an order fixes its prices, sets its stock aside at the sending location and records who did it. The database does all of that in one step, in `private.confirm_order`, so an order is never half confirmed and the last item can't be promised twice. If the sending location doesn't have enough of everything, the order stays a draft. A confirmed order can't be edited. Picking to Delivered, and cancelling, come in the next stage.

If two people edit the same order, the second to save is told to open it again, so nobody's changes are lost.

- `domain/`: the business rules
- `application/`: the actions people can take
- `adapters/`: reads and writes the database
- `ui/`: this feature's screen parts
