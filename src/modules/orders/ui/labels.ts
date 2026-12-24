import type { FulfilmentStep } from "@/modules/orders/domain/order-progress";
import type { OrderStatus } from "@/modules/orders/domain/order-status";
import type { OrderMethod } from "@/modules/orders/domain/order-totals";

const statusLabels: Record<OrderStatus, string> = {
  draft: "Draft",
  confirmed: "Confirmed",
  picking: "Picking",
  packed: "Packed",
  dispatched: "Dispatched",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

// Two statuses have another name when the customer collects the order.
export function statusLabel(status: OrderStatus, method: OrderMethod): string {
  if (method === "collection" && status === "packed") return "Ready to collect";
  if (method === "collection" && status === "delivered") return "Collected";

  return statusLabels[status];
}

// What the button for each step says, and what the step means.
export function describeStep(
  step: FulfilmentStep,
  method: OrderMethod,
  locationName: string,
): { button: string; explanation: string } {
  switch (step) {
    case "picking":
      return {
        button: "Start picking",
        explanation: `Collect the items from the shelves at ${locationName}.`,
      };
    case "packed":
      return method === "delivery"
        ? {
            button: "Mark as packed",
            explanation: "Check the items against the list and box them up.",
          }
        : {
            button: "Mark as ready to collect",
            explanation:
              "Check the items against the list, and keep them ready for the customer.",
          };
    case "dispatched":
      return {
        button: "Mark as dispatched",
        explanation: `Do this once the parcel has left. It takes the items off the stock at ${locationName}, and the order can't be cancelled afterwards.`,
      };
    case "delivered":
      return method === "delivery"
        ? {
            button: "Mark as delivered",
            explanation: "Do this once the customer has the parcel.",
          }
        : {
            button: "Mark as collected",
            explanation: `Do this once the customer has the items. It takes them off the stock at ${locationName}, and the order can't be cancelled afterwards.`,
          };
  }
}

export const methodLabels: Record<OrderMethod, string> = {
  delivery: "Delivery",
  collection: "Collect from shop",
};
