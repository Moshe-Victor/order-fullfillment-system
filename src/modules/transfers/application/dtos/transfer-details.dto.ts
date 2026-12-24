import type {
  TransferReason,
  TransferStatus,
  TransferStep,
} from "@/modules/transfers/domain/transfer-status";
import type { Size } from "@/shared/domain/sizes";

export interface TransferLine {
  variantId: string;
  productName: string;
  colour: string;
  size: Size;
  code: string;
  quantity: number;
  // What staff counted. Null until it arrives.
  receivedQuantity: number | null;
}

// Who did a step of a transfer, and when.
export interface TransferStepRecord {
  step: TransferStep;
  by: string;
  at: Date;
}

export interface TransferDetails {
  id: string;
  // The number people use, such as 12.
  number: number;
  status: TransferStatus;
  reason: TransferReason;
  from: { id: string; name: string };
  to: { id: string; name: string };
  // The order it was made for, or null if someone asked for it themselves.
  order: { id: string; number: number; isCancelled: boolean } | null;
  // Fewer arrived than were sent, and the manager hasn't looked into it yet.
  needsCheck: boolean;
  lines: TransferLine[];
  // Oldest first.
  history: TransferStepRecord[];
}
