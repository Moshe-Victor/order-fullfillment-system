import type { StockChangeReason } from "@/modules/inventory/domain/reasons";

export const reasonLabels: Record<StockChangeReason, string> = {
  "sold-in-shop": "Sold in shop",
  damaged: "Damaged",
  "stock-arrived": "New stock arrived",
  miscounted: "Miscounted",
  "starting-stock": "Starting stock",
  "order-dispatched": "Sent to a customer",
  "order-collected": "Collected by a customer",
  "transfer-sent": "Sent to another location",
  "transfer-received": "Arrived from another location",
  "not-found": "Couldn't be found",
};
