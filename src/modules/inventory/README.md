# Inventory

How much stock each location holds, and every change to it. The Stock page uses this module.

Built so far: how many of each size and colour every location has, adjustments by a manager, and the history of every change. Reserved stock and low-stock levels come in later stages.

The database changes a stock number itself when a row is added to the history, so the two always agree. A number can never go below zero.

- `domain/`: the business rules
- `application/`: the actions people can take
- `adapters/`: reads and writes the database
- `ui/`: this feature's screen parts
