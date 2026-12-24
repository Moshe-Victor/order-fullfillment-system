import type { OrderStatus } from "@/modules/orders/domain/order-status";
import type { OrderMethod } from "@/modules/orders/domain/order-totals";
import { ConflictError } from "@/shared/domain/errors/domain.errors";

// What staff can move an order to after it's confirmed.
export type FulfilmentStep = "picking" | "packed" | "dispatched" | "delivered";

// The one step that comes next, or null if there isn't one. A draft has its own step: see
// order-confirmation.ts. The database has the same rules.
export function findNextStep(
  status: OrderStatus,
  method: OrderMethod,
): FulfilmentStep | null {
  switch (status) {
    case "confirmed":
      return "picking";
    case "picking":
      return "packed";
    case "packed":
      // Nothing is sent for a collection: the customer takes it from the shop.
      return method === "delivery" ? "dispatched" : "delivered";
    case "dispatched":
      return "delivered";
    case "draft":
    case "delivered":
    case "cancelled":
      return null;
  }
}

// An order can be cancelled until it leaves, because returns aren't part of version 1.
export function canCancel(status: OrderStatus): boolean {
  return ["draft", "confirmed", "picking", "packed"].includes(status);
}

export function checkCanCancel(status: OrderStatus): void {
  if (status === "cancelled") {
    throw new ConflictError("This order has already been cancelled.");
  }
  if (!canCancel(status)) {
    throw new ConflictError(
      "This order has already left, so it can't be cancelled.",
    );
  }
}

// Whether the items are still set aside at the sending location.
export function isSetAside(status: OrderStatus): boolean {
  return ["confirmed", "picking", "packed"].includes(status);
}
