# Orders

Sales orders and their progress: Draft, Confirmed, Picking, Packed, Dispatched and Delivered. A collection skips Dispatched, and its last two steps are shown as Ready to collect and Collected. `domain/order-progress.ts` has the rules.

Built so far: creating and editing drafts, with the total and VAT (`domain/order-totals.ts`), confirming them (`domain/order-confirmation.ts`), moving them on to Delivered, cancelling them, and the history of each order. A draft stores no prices, so it always uses today's.

Confirming an order fixes its prices, sets its stock aside at the sending location and records who did it. The database does all of that in one step, in `private.confirm_order`, so an order is never half confirmed and the last item can't be promised twice. If the sending location doesn't have enough of everything, the order stays a draft. A confirmed order can't be edited.

Warehouse and shop staff move their own location's orders on, one step at a time, and a manager can do it everywhere. When a parcel is dispatched, or a customer collects, the database takes the items off the stock on hand (`private.move_order`). Only a manager can cancel, and only until the order leaves. That frees any stock set aside for it. The database checks all of these rules itself too.

Orders that need a transfer, and flags for missing items, come in a later stage.

If two people change the same order, the second is told to look at it again, so nobody's changes are lost.

- `domain/`: the business rules
- `application/`: the actions people can take
- `adapters/`: reads and writes the database
- `ui/`: this feature's screen parts
