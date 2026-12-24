import type { OrderStatus } from "@/modules/orders/domain/order-status";
import {
  ConflictError,
  ValidationError,
} from "@/shared/domain/errors/domain.errors";

// Where an order's items come from. The sending location's own stock is used first. The rest comes
// from other locations by transfer, and the order waits until everything has arrived.

// How many of each item one location can still promise, by variant id.
export interface LocationStock {
  id: string;
  name: string;
  kind: "warehouse" | "shop";
  available: Record<string, number>;
}

// Some of one item, and the location it comes from.
export interface Supply {
  variantId: string;
  fromLocationId: string;
  quantity: number;
}

interface NeededItem {
  variantId: string;
  quantity: number;
}

// One line of a confirmed order, and where its items are now.
export interface SuppliedLine {
  quantity: number;
  // Set aside at the sending location.
  reservedQuantity: number;
  // How many of those staff can't find.
  missingQuantity: number;
  // In transfers for this order that haven't arrived yet.
  comingQuantity: number;
}

// "items-missing" means the manager has to decide something. "waiting" sorts itself out once the
// transfers arrive.
export type SupplyState = "ready" | "waiting" | "items-missing";

// How many of an item can be promised in all the locations together.
export function countAvailable(
  variantId: string,
  stock: readonly LocationStock[],
): number {
  return stock.reduce(
    (sum, { available }) => sum + (available[variantId] ?? 0),
    0,
  );
}

// Shares an order out between locations: the sending location first, then the warehouse, then the
// shops by name. The database has the same rule, in private.confirm_order.
export function planSupply(
  items: readonly NeededItem[],
  sendingLocationId: string,
  stock: readonly LocationStock[],
): Supply[] {
  const inOrder = [...stock].sort(
    (a, b) =>
      Number(a.id !== sendingLocationId) - Number(b.id !== sendingLocationId) ||
      Number(a.kind === "shop") - Number(b.kind === "shop") ||
      a.name.localeCompare(b.name, "en-GB"),
  );

  return items.flatMap(({ variantId, quantity }) => {
    let stillNeeded = quantity;

    return inOrder.flatMap(({ id, available }) => {
      const taken = Math.min(stillNeeded, available[variantId] ?? 0);
      stillNeeded -= taken;

      return taken > 0
        ? [{ variantId, fromLocationId: id, quantity: taken }]
        : [];
    });
  });
}

// How many of an item are neither at the sending location nor on their way to it.
export function countUnsupplied(line: SuppliedLine): number {
  const { quantity, reservedQuantity, missingQuantity, comingQuantity } = line;

  return quantity - (reservedQuantity - missingQuantity) - comingQuantity;
}

export function findSupplyState(
  status: OrderStatus,
  lines: readonly SuppliedLine[],
): SupplyState {
  // Before this an order has no stock yet, and after it everything has been found.
  if (status !== "confirmed" && status !== "picking") return "ready";
  if (lines.some((line) => countUnsupplied(line) > 0)) return "items-missing";

  return lines.some(({ comingQuantity }) => comingQuantity > 0)
    ? "waiting"
    : "ready";
}

// Stops unless everything is ready, because each order goes out complete.
export function checkIsSupplied(
  status: OrderStatus,
  lines: readonly SuppliedLine[],
): void {
  const state = findSupplyState(status, lines);

  if (state === "waiting") {
    throw new ConflictError("This order is still waiting for stock to arrive.");
  }
  if (state === "items-missing") {
    throw new ConflictError(
      "Some of this order's items are missing. The manager has to deal with that first.",
    );
  }
}

// Whether staff can say that they can't find something. They say it once, then the manager decides.
export function canReportMissing(
  status: OrderStatus,
  lines: readonly SuppliedLine[],
): boolean {
  return (
    (status === "confirmed" || status === "picking") &&
    lines.some(({ reservedQuantity }) => reservedQuantity > 0) &&
    !hasReportedMissing(lines)
  );
}

export function hasReportedMissing(lines: readonly SuppliedLine[]): boolean {
  return lines.some(({ missingQuantity }) => missingQuantity > 0);
}

// Stops unless the numbers that staff entered make sense for the order.
export function checkReport(
  status: OrderStatus,
  lines: readonly (SuppliedLine & { variantId: string })[],
  missing: readonly NeededItem[],
): void {
  if (!canReportMissing(status, lines)) {
    throw new ConflictError(
      "Missing items can't be reported for this order now. Check its status.",
    );
  }

  for (const { variantId, quantity } of missing) {
    const line = lines.find((item) => item.variantId === variantId);

    if (!line || !Number.isInteger(quantity) || quantity < 0) {
      throw new ValidationError(
        "Each number must be a whole number, 0 or more.",
      );
    }
    if (quantity > line.reservedQuantity) {
      throw new ValidationError(
        `Only ${line.reservedQuantity} of that item should be there, so ${quantity} can't be missing.`,
      );
    }
  }
  if (!missing.some(({ quantity }) => quantity > 0)) {
    throw new ValidationError("Enter how many you can't find.");
  }
}

// The locations that could supply an item the order still needs. If staff couldn't find it at the
// sending location, that one isn't offered.
export function findReplacementSources(
  line: SuppliedLine & { variantId: string },
  sendingLocationId: string,
  stock: readonly LocationStock[],
): LocationStock[] {
  return stock.filter(
    ({ id, available }) =>
      (available[line.variantId] ?? 0) > 0 &&
      (id !== sendingLocationId || line.missingQuantity === 0),
  );
}

// Works out how many each chosen location sends. If one has fewer than the order needs, it sends
// what it has, and the manager chooses again for the rest.
export function planReplacements(
  lines: readonly (SuppliedLine & { variantId: string })[],
  sendingLocationId: string,
  stock: readonly LocationStock[],
  chosen: readonly { variantId: string; fromLocationId: string }[],
): Supply[] {
  if (chosen.length === 0) {
    throw new ValidationError("Choose a location for at least one item.");
  }

  return chosen.map(({ variantId, fromLocationId }) => {
    const line = lines.find((item) => item.variantId === variantId);
    if (!line || countUnsupplied(line) === 0) {
      throw new ConflictError(
        "This order doesn't need one of those items any more.",
      );
    }

    const source = findReplacementSources(line, sendingLocationId, stock).find(
      ({ id }) => id === fromLocationId,
    );
    if (!source) {
      throw new ConflictError(
        "That location doesn't have the item any more. Choose another one.",
      );
    }

    return {
      variantId,
      fromLocationId,
      quantity: Math.min(countUnsupplied(line), source.available[variantId]),
    };
  });
}
