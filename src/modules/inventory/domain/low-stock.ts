import { ValidationError } from "@/shared/domain/errors/domain.errors";

// The database has the same limit. It catches slips such as an extra zero.
const highestLevel = 10_000;

// An item is low when the number that can still be promised falls to its low-stock level.
export function isLowStock(available: number, lowStockLevel: number): boolean {
  return available <= lowStockLevel;
}

export function checkLowStockLevel(level: number): void {
  if (!Number.isInteger(level) || level < 0 || level > highestLevel) {
    throw new ValidationError(
      `The low-stock level must be a whole number from 0 to ${highestLevel.toLocaleString("en-GB")}.`,
    );
  }
}
