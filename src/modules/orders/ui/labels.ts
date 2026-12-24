import type { OrderStatus } from "@/modules/orders/application/dtos/order-details.dto";
import type { OrderMethod } from "@/modules/orders/domain/order-totals";

export const statusLabels: Record<OrderStatus, string> = { draft: "Draft" };

export const methodLabels: Record<OrderMethod, string> = {
  delivery: "Delivery",
  collection: "Collect from shop",
};
