// The reasons a manager can give for adjusting stock, and which way each one can go.
const adjustmentReasons = {
  "sold-in-shop": { takesOff: true, adds: false },
  damaged: { takesOff: true, adds: false },
  "stock-arrived": { takesOff: false, adds: true },
  miscounted: { takesOff: true, adds: true },
} as const;

export type AdjustmentReason = keyof typeof adjustmentReasons;

// These only appear in the history. Nobody can choose them.
const automaticReasons = [
  "starting-stock",
  "order-dispatched",
  "order-collected",
  "transfer-sent",
  "transfer-received",
  "not-found",
] as const;

export type StockChangeReason =
  AdjustmentReason | (typeof automaticReasons)[number];

export type Direction = "take-off" | "add";

export function reasonsFor(direction: Direction): AdjustmentReason[] {
  return (Object.keys(adjustmentReasons) as AdjustmentReason[]).filter(
    (reason) =>
      direction === "add"
        ? adjustmentReasons[reason].adds
        : adjustmentReasons[reason].takesOff,
  );
}

export function isAdjustmentReason(value: string): value is AdjustmentReason {
  return Object.hasOwn(adjustmentReasons, value);
}

export function isStockChangeReason(value: string): value is StockChangeReason {
  return (
    automaticReasons.some((reason) => reason === value) ||
    isAdjustmentReason(value)
  );
}
