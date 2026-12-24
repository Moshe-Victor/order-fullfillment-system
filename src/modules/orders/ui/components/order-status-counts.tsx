import Link from "next/link";

import type { OrderOverview } from "@/modules/orders/application/dtos/order-overview.dto";
import {
  type OrderStatus,
  orderStatuses,
} from "@/modules/orders/domain/order-status";

// Deliveries and collections are counted together, so two statuses need both of their names.
const labels: Record<OrderStatus, string> = {
  draft: "Draft",
  confirmed: "Confirmed",
  picking: "Picking",
  packed: "Packed or ready to collect",
  dispatched: "Dispatched",
  delivered: "Delivered or collected",
  cancelled: "Cancelled",
};

// How many orders are at each status.
export function OrderStatusCounts({
  countsByStatus,
  heldUp,
}: Pick<OrderOverview, "countsByStatus" | "heldUp">) {
  return (
    <section aria-labelledby="order-status-counts" className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="order-status-counts" className="text-lg font-medium">
          Orders at each status
        </h2>
        <Link
          href="/orders"
          className="text-sm font-medium underline decoration-muted-foreground/50 underline-offset-4 hover:decoration-current"
        >
          See all orders
        </Link>
      </div>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-6 rounded-lg border bg-card p-4 sm:grid-cols-4 xl:grid-cols-7">
        {orderStatuses.map((status) => (
          <div key={status} className="flex flex-col-reverse justify-end">
            <dt className="text-sm text-muted-foreground">{labels[status]}</dt>
            <dd className="text-2xl font-semibold">
              {countsByStatus[status].toLocaleString("en-GB")}
            </dd>
          </div>
        ))}
      </dl>
      {heldUp.length > 0 && (
        <p className="text-sm text-muted-foreground">
          Orders that are held up count as Confirmed or Picking here. The Orders
          page shows them as &ldquo;Waiting for stock&rdquo; or &ldquo;Items
          missing&rdquo; instead.
        </p>
      )}
    </section>
  );
}
