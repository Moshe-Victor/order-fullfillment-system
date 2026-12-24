import type { OrderStatus } from "@/modules/orders/domain/order-status";
import { ConflictError } from "@/shared/domain/errors/domain.errors";

// One line of an order, and how many all the locations together can still promise.
export interface LineToReserve {
  productName: string;
  colour: string;
  size: string;
  quantity: number;
  available: number;
}

// The lines that there isn't enough for anywhere.
export function findShortages<Line extends LineToReserve>(
  lines: readonly Line[],
): Line[] {
  return lines.filter(({ quantity, available }) => quantity > available);
}

export function describeShortage(line: LineToReserve): string {
  const { productName, colour, size, quantity, available } = line;

  return `${productName}, ${colour}, ${size}: needs ${quantity}, and ${available} available`;
}

// Stops unless the order is a draft and there's enough of everything. If some of it is in another
// location, a transfer brings it over: see order-supply.ts.
export function checkCanConfirm(
  status: OrderStatus,
  lines: readonly LineToReserve[],
): void {
  if (status === "cancelled") {
    throw new ConflictError("This order has been cancelled.");
  }
  if (status !== "draft") {
    throw new ConflictError("This order has already been confirmed.");
  }

  if (findShortages(lines).length > 0) {
    throw new ConflictError("There isn't enough stock to confirm this order.");
  }
}
