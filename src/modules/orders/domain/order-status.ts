// Later stages add the other statuses.
export const orderStatuses = ["draft", "confirmed"] as const;

export type OrderStatus = (typeof orderStatuses)[number];

export function isOrderStatus(value: string): value is OrderStatus {
  return orderStatuses.some((status) => status === value);
}
