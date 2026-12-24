import { ValidationError } from "@/shared/domain/errors/domain.errors";

// How many of one item staff counted when a transfer arrived.
export interface CountedItem {
  variantId: string;
  quantity: number;
}

interface SentLine {
  variantId: string;
  quantity: number;
}

// Stops unless every item was counted once, and no more arrived than were sent.
export function checkCounts(
  sent: readonly SentLine[],
  counted: readonly CountedItem[],
): void {
  const counts = new Map(
    counted.map(({ variantId, quantity }) => [variantId, quantity]),
  );

  if (
    counted.length !== sent.length ||
    sent.some(({ variantId }) => !counts.has(variantId))
  ) {
    throw new ValidationError("Count every item in the transfer.");
  }

  for (const { variantId, quantity } of sent) {
    const count = counts.get(variantId)!;

    if (!Number.isInteger(count) || count < 0) {
      throw new ValidationError(
        "Each count must be a whole number, 0 or more.",
      );
    }
    if (count > quantity) {
      throw new ValidationError(
        `You counted ${count}, but only ${quantity} were sent. Enter ${quantity}, and ask the manager to adjust the stock for the rest.`,
      );
    }
  }
}

// How many items never arrived. It's 0 until the transfer has been counted.
export function countMissing(
  lines: readonly { quantity: number; receivedQuantity: number | null }[],
): number {
  return lines.reduce(
    (sum, { quantity, receivedQuantity }) =>
      sum + (receivedQuantity === null ? 0 : quantity - receivedQuantity),
    0,
  );
}
