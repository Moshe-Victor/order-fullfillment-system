import Link from "next/link";

import type { OrderSummary } from "@/modules/orders/application/dtos/order-summary.dto";

// Tells the manager which orders have stopped because items are missing.
export function MissingItemsNotice({ orders }: { orders: OrderSummary[] }) {
  const stopped = orders.filter(
    ({ supplyState }) => supplyState === "items-missing",
  );
  if (stopped.length === 0) return null;

  return (
    <section
      aria-label="Orders with missing items"
      className="space-y-2 rounded-lg border border-destructive/50 p-4 text-sm"
    >
      <h2 className="text-lg font-medium">These orders need you</h2>
      <p className="text-muted-foreground">
        Some of their items are missing. Open each one to get them from
        somewhere else, or to cancel it.
      </p>
      <ul className="space-y-1">
        {stopped.map(({ id, number, customerName }) => (
          <li key={id}>
            <Link
              href={`/orders/${id}`}
              className="font-medium underline decoration-muted-foreground/50 underline-offset-4 hover:decoration-current"
            >
              Order {number}
            </Link>{" "}
            for {customerName}
          </li>
        ))}
      </ul>
    </section>
  );
}
