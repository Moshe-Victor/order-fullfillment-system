import type { StockChange } from "@/modules/inventory/application/dtos/stock-change.dto";
import type { StockItem } from "@/modules/inventory/application/dtos/stock-item.dto";
import type { StockRepository } from "@/modules/inventory/application/ports/stock.repository";
import type { StockAdjustment } from "@/modules/inventory/domain/entities/stock-adjustment.entity";
import { StockLevel } from "@/modules/inventory/domain/entities/stock-level.entity";
import { NotFoundError } from "@/shared/domain/errors/domain.errors";

export const warehouseId = "10000000-0000-4000-8000-000000000001";
export const shopId = "10000000-0000-4000-8000-000000000002";
export const variantId = "30000000-0000-4000-8000-000000000001";

// Makes a blue, medium T-shirt with 10 in the warehouse and 3 in the shop.
export function makeStockItem(change: Partial<StockItem> = {}): StockItem {
  return {
    variantId,
    productId: "20000000-0000-4000-8000-000000000001",
    productName: "Classic T-shirt",
    colour: "Blue",
    size: "M",
    code: "TSH-001-BLU-M",
    onHand: { [warehouseId]: 10, [shopId]: 3 },
    reserved: { [warehouseId]: 0, [shopId]: 0 },
    requested: { [warehouseId]: 0, [shopId]: 0 },
    inTransit: { [warehouseId]: 0, [shopId]: 0 },
    lowStockLevel: { [warehouseId]: 10, [shopId]: 3 },
    ...change,
  };
}

// Keeps stock in memory instead of a database. Like the database, it changes the number and adds to
// the history together.
export class InMemoryStockRepository implements StockRepository {
  readonly history: (StockChange & { variantId: string })[] = [];
  private items: StockItem[];

  constructor(items: StockItem[]) {
    this.items = items;
  }

  async findAllItems() {
    return this.items;
  }

  async findItem(id: string) {
    return this.items.find((item) => item.variantId === id) ?? null;
  }

  async findLevel(id: string, locationId: string) {
    const item = await this.findItem(id);
    const onHand = item?.onHand[locationId];
    const reserved = item?.reserved[locationId];

    return onHand === undefined || reserved === undefined
      ? null
      : StockLevel.create({ variantId: id, locationId, onHand, reserved });
  }

  async findHistory(id: string, limit: number) {
    return this.history
      .filter((change) => change.variantId === id)
      .slice(0, limit);
  }

  async saveAdjustment(adjustment: StockAdjustment) {
    const { variantId, locationId, quantity, reason, note } = adjustment;
    const level = await this.findLevel(variantId, locationId);
    if (!level) throw new Error("There is no such stock number.");

    const changed = level.changeBy(quantity);
    this.items = this.items.map((item) =>
      item.variantId === variantId
        ? { ...item, onHand: { ...item.onHand, [locationId]: changed.onHand } }
        : item,
    );
    this.history.unshift({
      id: String(this.history.length),
      variantId,
      locationId,
      quantity,
      onHandAfter: changed.onHand,
      reason,
      note,
      changedBy: "Grace Lewis",
      changedAt: new Date("2026-12-24T12:00:00Z"),
    });

    return changed.onHand;
  }

  async saveLowStockLevel(id: string, locationId: string, level: number) {
    if (!(await this.findLevel(id, locationId))) throw new NotFoundError();

    this.items = this.items.map((item) =>
      item.variantId === id
        ? {
            ...item,
            lowStockLevel: { ...item.lowStockLevel, [locationId]: level },
          }
        : item,
    );
  }
}
