# Orders

Sales orders and their progress: Draft, Confirmed, Picking, Packed, Dispatched and Delivered. A collection skips Dispatched, and its last two steps are shown as Ready to collect and Collected. `domain/order-progress.ts` has the rules.

Built so far: creating and editing drafts, with the total and VAT (`domain/order-totals.ts`), confirming them (`domain/order-confirmation.ts`), moving them on to Delivered, cancelling them, and the history of each order. A draft stores no prices, so it always uses today's.

Confirming an order fixes its prices, sets its stock aside at the sending location and records who did it. The database does all of that in one step, in `private.confirm_order`, so an order is never half confirmed and the last item can't be promised twice. If there isn't enough in all the locations together, the order stays a draft. A confirmed order can't be edited.

Warehouse and shop staff move their own location's orders on, one step at a time, and a manager can do it everywhere. When a parcel is dispatched, or a customer collects, the database takes the items off the stock on hand (`private.move_order`). Only a manager can cancel, and only until the order leaves. That frees any stock set aside for it. The database checks all of these rules itself too.

When the sending location doesn't have everything, confirming takes the rest from the warehouse, then from the shops by name, and requests a transfer from each. `domain/order-supply.ts` has the rule, so the page can show it before confirming, and `private.confirm_order` has the same one. What arrives is set aside for the order straight away.

The order's status stays Confirmed or Picking meanwhile, but the screens show what's holding it up:

- **Waiting for stock:** some items are on their way. Nothing moves on until everything is there, so each order goes out complete.
- **Items missing:** the manager has to decide. Either fewer arrived than were sent, a transfer was cancelled, or staff reported that they can't find something. The manager gets others from another location, or cancels the order. Items that staff couldn't find are then taken off the stock.

Cancelling an order also cancels its transfers that haven't been sent. The ones already on their way arrive as ordinary stock.

The dashboard uses `domain/order-overview.ts` to count the orders at each status and add up the ones confirmed today and in the last 7 days. Days are UK days, and cancelled orders are left out of the value.

If two people change the same order, the second is told to look at it again, so nobody's changes are lost.

- `domain/`: the business rules
- `application/`: the actions people can take
- `adapters/`: reads and writes the database
- `ui/`: this feature's screen parts
