import type { OrderStatus } from "@/modules/orders/domain/order-status";
import type { OrderMethod } from "@/modules/orders/domain/order-totals";

// One line of the order list, as it's stored.
export interface OrderListRecord {
  id: string;
  number: number;
  status: OrderStatus;
  customerName: string;
  method: OrderMethod;
  // Where it's packed, or the shop it's collected from.
  sendingLocationName: string;
  createdAt: Date;
  lines: { unitPricePence: number; quantity: number }[];
}

// One line of the order list. It's plain data, so a page can send it to the browser.
export interface OrderSummary extends Omit<OrderListRecord, "lines"> {
  // 2 T-shirts and 1 belt make 3.
  itemCount: number;
  totalPence: number;
}
