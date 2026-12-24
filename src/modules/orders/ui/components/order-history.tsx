import Link from "next/link";

import type { OrderSummary } from "@/modules/orders/application/dtos/order-summary.dto";
import { statusLabel } from "@/modules/orders/ui/labels";
import { formatPence } from "@/shared/domain/money";
import { formatDateAndTime } from "@/shared/lib/dates";

// One customer's orders, newest first.
export function OrderHistory({ orders }: { orders: OrderSummary[] }) {
  if (orders.length === 0) {
    return (
      <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
        No orders yet.
      </p>
    );
  }

  return (
    <div className="overflow-x-auto rounded-lg border">
      <table className="w-full text-left text-sm whitespace-nowrap">
        <thead className="bg-muted">
          <tr>
            <th className="px-4 py-2 font-medium">Order</th>
            <th className="px-4 py-2 font-medium">Created</th>
            <th className="px-4 py-2 font-medium">Status</th>
            <th className="px-4 py-2 text-right font-medium">Items</th>
            <th className="px-4 py-2 text-right font-medium">Total</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {orders.map((order) => (
            <tr key={order.id}>
              <td className="px-4 py-2">
                <Link
                  href={`/orders/${order.id}`}
                  className="font-medium underline decoration-muted-foreground/50 underline-offset-4 hover:decoration-current"
                >
                  {order.number}
                </Link>
              </td>
              <td className="px-4 py-2">
                {formatDateAndTime(order.createdAt)}
              </td>
              <td className="px-4 py-2">
                {statusLabel(order.status, order.method, order.supplyState)}
              </td>
              <td className="px-4 py-2 text-right tabular-nums">
                {order.itemCount}
              </td>
              <td className="px-4 py-2 text-right tabular-nums">
                {formatPence(order.totalPence)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
