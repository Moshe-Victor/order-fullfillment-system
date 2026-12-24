import {
  type OrderStatus,
  orderStatuses,
} from "@/modules/orders/domain/order-status";
import { toUkDay } from "@/shared/domain/calendar-day";

// The sums behind the manager's dashboard.

export function countByStatus(
  orders: readonly { status: OrderStatus }[],
): Record<OrderStatus, number> {
  const counts = Object.fromEntries(
    orderStatuses.map((status) => [status, 0]),
  ) as Record<OrderStatus, number>;

  for (const { status } of orders) counts[status] += 1;

  return counts;
}

export interface ConfirmedValue {
  orderCount: number;
  totalPence: number;
}

// Adds up the orders confirmed in the last few days, counting today as one of them. An order counts
// on the day it was confirmed, however far it has got since. Cancelled ones are left out.
export function sumConfirmed(
  orders: readonly {
    status: OrderStatus;
    confirmedAt: Date | null;
    totalPence: number;
  }[],
  days: number,
  now: Date,
): ConfirmedValue {
  const today = toUkDay(now);
  const counted = orders.filter(({ status, confirmedAt }) => {
    if (status === "cancelled" || !confirmedAt) return false;
    const day = toUkDay(confirmedAt);

    return day > today - days && day <= today;
  });

  return {
    orderCount: counted.length,
    totalPence: counted.reduce((sum, { totalPence }) => sum + totalPence, 0),
  };
}
