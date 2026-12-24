import type { OrderSummary } from "@/modules/orders/application/dtos/order-summary.dto";
import type { ConfirmedValue } from "@/modules/orders/domain/order-overview";
import type { OrderStatus } from "@/modules/orders/domain/order-status";

// What the dashboard says about orders.
export interface OrderOverview {
  countsByStatus: Record<OrderStatus, number>;
  // Orders that can't carry on yet. The ones that need the manager come first, then the oldest.
  heldUp: OrderSummary[];
  confirmedToday: ConfirmedValue;
  // Today and the six days before it.
  confirmedInLastSevenDays: ConfirmedValue;
}
