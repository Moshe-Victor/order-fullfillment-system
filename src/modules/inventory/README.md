# Inventory

How much stock each location holds, and every change to it. The Stock page uses this module.

Built so far: how many of each size and colour every location has, adjustments by a manager, and the history of every change, including items that left with an order. Low-stock levels come in a later stage.

Each location has three numbers for every size and colour. On hand is what's physically there. Reserved is set aside for confirmed orders, and the database changes it when an order is confirmed, cancelled or leaves. Available is on hand minus reserved, so it's what can still be promised.

The database changes a stock number itself when a row is added to the history, so the two always agree. A number can never go below zero, or below what's reserved.

- `domain/`: the business rules
- `application/`: the actions people can take
- `adapters/`: reads and writes the database
- `ui/`: this feature's screen parts
