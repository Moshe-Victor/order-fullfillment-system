import type { OrderTotals } from "@/modules/orders/domain/order-totals";
import { formatPence } from "@/shared/domain/money";

// The sums at the bottom of an order.
export function OrderTotalsList({ totals }: { totals: OrderTotals }) {
  const { itemsPence, deliveryPence, totalPence, vatPence } = totals;

  return (
    <dl
      aria-label="Order total"
      className="ml-auto grid w-full max-w-64 grid-cols-[1fr_auto] gap-y-1 text-sm tabular-nums"
    >
      <dt>Items</dt>
      <dd className="pl-6 text-right">{formatPence(itemsPence)}</dd>
      <dt>Delivery</dt>
      <dd className="pl-6 text-right">
        {deliveryPence === 0 ? "Free" : formatPence(deliveryPence)}
      </dd>
      <dt className="border-t pt-2 text-base font-semibold">Total</dt>
      <dd className="border-t pt-2 pl-6 text-right text-base font-semibold">
        {formatPence(totalPence)}
      </dd>
      <dt className="text-muted-foreground">VAT in the total (20%)</dt>
      <dd className="pl-6 text-right text-muted-foreground">
        {formatPence(vatPence)}
      </dd>
    </dl>
  );
}
