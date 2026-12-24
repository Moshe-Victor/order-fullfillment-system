import type {
  TransferReason,
  TransferStatus,
  TransferStep,
} from "@/modules/transfers/domain/transfer-status";

export const reasonLabels: Record<TransferReason, string> = {
  "shop-running-low": "Shop running low",
  "customer-collection": "Customer collection",
  "complete-an-order": "Bringing an order together",
};

export const stepLabels: Record<TransferStep, string> = {
  requested: "Requested",
  sent: "Sent",
  received: "Received",
  cancelled: "Cancelled",
  checked: "Missing items checked",
};

export function statusLabel(
  status: TransferStatus,
  missingCount: number,
): string {
  return missingCount > 0
    ? `${stepLabels[status]}, ${missingCount} missing`
    : stepLabels[status];
}
