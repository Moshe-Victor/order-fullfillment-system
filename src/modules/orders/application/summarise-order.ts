import type {
  OrderListRecord,
  OrderSummary,
} from "@/modules/orders/application/dtos/order-summary.dto";
import { findSupplyState } from "@/modules/orders/domain/order-supply";
import { calculateOrderTotals } from "@/modules/orders/domain/order-totals";

// Works out an order's total and what's holding it up. The order list and the dashboard share it, so
// their numbers always match.
export function summariseOrder({
  lines,
  ...order
}: OrderListRecord): OrderSummary {
  return {
    ...order,
    supplyState: findSupplyState(order.status, lines),
    itemCount: lines.reduce((sum, { quantity }) => sum + quantity, 0),
    totalPence: calculateOrderTotals(order.method, lines).totalPence,
  };
}
