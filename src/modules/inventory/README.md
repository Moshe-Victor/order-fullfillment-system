# Inventory

How much stock each location holds, and every change to it. The Stock page uses this module.

Built so far: how many of each size and colour every location has, adjustments by a manager, the history of every change, including items that left with an order or moved in a transfer, and the low-stock list.

Each location has these numbers for every size and colour. On hand is what's physically there. Reserved is set aside for confirmed orders and requested transfers, and the database changes it as they move on. Available is on hand minus reserved, so it's what can still be promised. Requested and in transit are items coming from another location, which don't count until they arrive.

An item is on the low-stock list when its available number falls to its low-stock level (`domain/low-stock.ts`). The levels start at 10 in the warehouse and 3 in each shop, and a manager can change them.

The database changes a stock number itself when a row is added to the history, so the two always agree. A number can never go below zero, or below what's reserved.

- `domain/`: the business rules
- `application/`: the actions people can take
- `adapters/`: reads and writes the database
- `ui/`: this feature's screen parts
