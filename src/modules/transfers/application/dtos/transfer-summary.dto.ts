import type {
  TransferReason,
  TransferStatus,
} from "@/modules/transfers/domain/transfer-status";

// One line of the transfer list. It's plain data, so a page can send it to the browser.
export interface TransferSummary {
  id: string;
  number: number;
  status: TransferStatus;
  reason: TransferReason;
  // The number of the order it was made for, or null.
  orderNumber: number | null;
  fromName: string;
  toName: string;
  // 2 T-shirts and 1 belt make 3.
  itemCount: number;
  // How many of them never arrived.
  missingCount: number;
  needsCheck: boolean;
  requestedAt: Date;
}
