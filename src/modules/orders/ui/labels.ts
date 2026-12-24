import type { FulfilmentStep } from "@/modules/orders/domain/order-progress";
import type { SupplyState } from "@/modules/orders/domain/order-supply";
import type {
  OrderStatus,
  OrderStep,
} from "@/modules/orders/domain/order-status";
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
// An order that can't carry on yet says why instead.
export function statusLabel(
  status: OrderStatus,
  method: OrderMethod,
  supplyState: SupplyState = "ready",
): string {
  if (supplyState === "waiting") return "Waiting for stock";
  if (supplyState === "items-missing") return "Items missing";
  if (method === "collection" && status === "packed") return "Ready to collect";
  if (method === "collection" && status === "delivered") return "Collected";

  return statusLabels[status];
}

// What an order's history calls each step.
export function stepLabel(step: OrderStep, method: OrderMethod): string {
  switch (step) {
    case "items-missing":
      return "Items reported missing";
    case "items-found":
      return "Missing items found";
    case "items-replaced":
      return "Missing items replaced";
    default:
      return statusLabel(step, method);
  }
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
