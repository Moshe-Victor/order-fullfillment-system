import type { OrderSummary } from "@/modules/orders/application/dtos/order-summary.dto";
import { statusLabel } from "@/modules/orders/ui/labels";
import { OverviewCard, OverviewItem } from "@/shared/layout/overview-card";

// The orders that are waiting for stock, or need the manager because items are missing.
export function HeldUpOrders({ orders }: { orders: OrderSummary[] }) {
  return (
    <OverviewCard
      title="Orders held up"
      count={orders.length}
      emptyText="No orders are waiting for stock or missing items."
      link={{ href: "/orders", text: "See all orders" }}
    >
      {orders.map(
        ({ id, number, customerName, status, method, supplyState }) => (
          <OverviewItem
            key={id}
            href={`/orders/${id}`}
            name={`Order ${number}`}
            detail={customerName}
            note={statusLabel(status, method, supplyState)}
            isUrgent={supplyState === "items-missing"}
          />
        ),
      )}
    </OverviewCard>
  );
}
