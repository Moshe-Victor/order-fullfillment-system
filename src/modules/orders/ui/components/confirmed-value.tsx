import type { OrderOverview } from "@/modules/orders/application/dtos/order-overview.dto";
import { formatPence } from "@/shared/domain/money";

// How much the orders confirmed today and this week add up to.
export function ConfirmedValue({
  confirmedToday,
  confirmedInLastSevenDays,
}: Pick<OrderOverview, "confirmedToday" | "confirmedInLastSevenDays">) {
  const periods = [
    { label: "Today", value: confirmedToday },
    { label: "Last 7 days, including today", value: confirmedInLastSevenDays },
  ];

  return (
    <section aria-labelledby="confirmed-value" className="space-y-3">
      <div className="space-y-1">
        <h2 id="confirmed-value" className="text-lg font-medium">
          Value of confirmed orders
        </h2>
        <p className="text-sm text-muted-foreground">
          Counted on the day each order was confirmed, including VAT and
          delivery. Cancelled orders are left out.
        </p>
      </div>
      <dl className="grid gap-4 sm:grid-cols-2">
        {periods.map(({ label, value: { orderCount, totalPence } }) => (
          <div key={label} className="rounded-lg border bg-card p-4">
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd>
              <span className="block text-3xl font-semibold tracking-tight">
                {formatPence(totalPence)}
              </span>
              <span className="text-sm text-muted-foreground">
                {orderCount === 1
                  ? "1 order"
                  : `${orderCount.toLocaleString("en-GB")} orders`}
              </span>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
