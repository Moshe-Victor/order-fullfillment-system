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

// What an order's history can show: each status it reached, and what happened to missing items.
const missingItemSteps = [
  "items-missing",
  "items-found",
  "items-replaced",
] as const;

export type OrderStep = OrderStatus | (typeof missingItemSteps)[number];

export function isOrderStep(value: string): value is OrderStep {
  return (
    missingItemSteps.some((step) => step === value) || isOrderStatus(value)
  );
}

export function isOrderStatus(value: string): value is OrderStatus {
  return orderStatuses.some((status) => status === value);
}
