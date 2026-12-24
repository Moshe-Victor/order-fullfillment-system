import type { StockChangeReason } from "@/modules/inventory/domain/reasons";

// One line of the stock history.
export interface StockChange {
  id: string;
  locationId: string;
  // 5 means five were added. -2 means two were taken off.
  quantity: number;
  onHandAfter: number;
  reason: StockChangeReason;
  note: string;
  changedBy: string;
  changedAt: Date;
}
