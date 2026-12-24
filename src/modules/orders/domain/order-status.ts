// In the order they happen. A collection is never dispatched, and an order can be cancelled until it
// leaves.
export const orderStatuses = [
  "draft",
  "confirmed",
  "picking",
  "packed",
  "dispatched",
  "delivered",
  "cancelled",
] as const;

export type OrderStatus = (typeof orderStatuses)[number];

export function isOrderStatus(value: string): value is OrderStatus {
  return orderStatuses.some((status) => status === value);
}
