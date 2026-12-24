import type { StockChange } from "@/modules/inventory/application/dtos/stock-change.dto";
import type { StockItem } from "@/modules/inventory/application/dtos/stock-item.dto";
import type { StockAdjustment } from "@/modules/inventory/domain/entities/stock-adjustment.entity";
import type { StockLevel } from "@/modules/inventory/domain/entities/stock-level.entity";

// What the use cases need from wherever stock is stored.
export interface StockRepository {
  findAllItems(): Promise<StockItem[]>;
  findItem(variantId: string): Promise<StockItem | null>;
  findLevel(variantId: string, locationId: string): Promise<StockLevel | null>;
  // The latest changes to one size and colour, newest first.
  findHistory(variantId: string, limit: number): Promise<StockChange[]>;
  // Changes the number and adds to the history in one step. Gives the number that was saved, which
  // counts anything someone else changed a moment before. Throws a ConflictError if that left too few.
  saveAdjustment(adjustment: StockAdjustment): Promise<number>;
  // Throws a NotFoundError if there is no such item or location.
  saveLowStockLevel(
    variantId: string,
    locationId: string,
    level: number,
  ): Promise<void>;
}
