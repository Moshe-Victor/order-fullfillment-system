// In the order they happen. A transfer can be cancelled until it's sent.
export const transferStatuses = [
  "requested",
  "sent",
  "received",
  "cancelled",
] as const;

export type TransferStatus = (typeof transferStatuses)[number];

export function isTransferStatus(value: string): value is TransferStatus {
  return transferStatuses.some((status) => status === value);
}

// What a transfer's history can show. "checked" means the manager has looked into missing items.
export type TransferStep = TransferStatus | "checked";

export function isTransferStep(value: string): value is TransferStep {
  return value === "checked" || isTransferStatus(value);
}

// Why stock moves, from the plan.
export const transferReasons = [
  "shop-running-low",
  "customer-collection",
  "complete-an-order",
] as const;

export type TransferReason = (typeof transferReasons)[number];

export function isTransferReason(value: string): value is TransferReason {
  return transferReasons.some((reason) => reason === value);
}
