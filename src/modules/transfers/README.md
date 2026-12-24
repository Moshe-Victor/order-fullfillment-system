# Transfers

Stock moving between the warehouse and the shops, with its tracking history: Requested, Sent and Received. `domain/transfer-progress.ts` has the rules.

Built so far: requesting a transfer, sending it, counting what arrives, cancelling, and the history of each transfer.

- **Requested:** the items are set aside where they'll leave from, so nobody else can promise them. It can still be cancelled, which frees them.
- **Sent:** the items leave that location's stock and are in transit. They aren't in any location's number on hand.
- **Received:** staff count what arrived, and that's added to the new location. If any are missing, the manager sees a notice until they mark it as checked.

Staff can request a transfer to or from the location where they work. They send from there and receive there. A manager can do it everywhere.

The database moves the stock itself in the same step as the status, in `private.move_transfer`, so a transfer is never half done. It checks all of these rules too.

The database also makes transfers itself, for orders whose items are at another location: see the orders module's README. They work the same way, but show their order, and what arrives is set aside for it. If one is cancelled or arrives short, the manager is told that the order needs items from somewhere else.

- `domain/`: the business rules
- `application/`: the actions people can take
- `adapters/`: reads and writes the database
- `ui/`: this feature's screen parts
