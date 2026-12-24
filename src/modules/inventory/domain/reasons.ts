// The reasons a manager can give for adjusting stock, and which way each one can go.
const adjustmentReasons = {
  "sold-in-shop": { takesOff: true, adds: false },
  damaged: { takesOff: true, adds: false },
  "stock-arrived": { takesOff: false, adds: true },
  miscounted: { takesOff: true, adds: true },
} as const;

export type AdjustmentReason = keyof typeof adjustmentReasons;

// "starting-stock" only appears in the history. Nobody can choose it.
export type StockChangeReason = AdjustmentReason | "starting-stock";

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
  return value === "starting-stock" || isAdjustmentReason(value);
}
