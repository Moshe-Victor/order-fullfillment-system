import type { OrderStatus } from "@/modules/orders/domain/order-status";
import type { OrderMethod } from "@/modules/orders/domain/order-totals";

export const statusLabels: Record<OrderStatus, string> = {
  draft: "Draft",
  confirmed: "Confirmed",
};

export const methodLabels: Record<OrderMethod, string> = {
  delivery: "Delivery",
  collection: "Collect from shop",
};
