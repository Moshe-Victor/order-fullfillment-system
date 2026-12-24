import type { Tables } from "@/infrastructure/supabase/database.types";
import type { StockChange } from "@/modules/inventory/application/dtos/stock-change.dto";
import type { StockItem } from "@/modules/inventory/application/dtos/stock-item.dto";
import { isStockChangeReason } from "@/modules/inventory/domain/reasons";
import { ValidationError } from "@/shared/domain/errors/domain.errors";
import { isSize } from "@/shared/domain/sizes";

export type StockItemRow = Tables<"product_variants"> & {
  products: Pick<Tables<"products">, "name">;
  stock_levels: Pick<
    Tables<"stock_levels">,
    | "location_id"
    | "on_hand"
    | "reserved"
    | "requested"
    | "in_transit"
    | "low_stock_level"
  >[];
};

export function toStockItem(row: StockItemRow): StockItem {
  if (!isSize(row.size)) {
    throw new ValidationError(`The size "${row.size}" is not valid.`);
  }

  // One number for every location, by the location's id.
  function byLocation(
    getNumber: (level: StockItemRow["stock_levels"][number]) => number,
  ) {
    return Object.fromEntries(
      row.stock_levels.map((level) => [level.location_id, getNumber(level)]),
    );
  }

  return {
    variantId: row.id,
    productId: row.product_id,
    productName: row.products.name,
    colour: row.colour,
    size: row.size,
    code: row.code,
    onHand: byLocation((level) => level.on_hand),
    reserved: byLocation((level) => level.reserved),
    requested: byLocation((level) => level.requested),
    inTransit: byLocation((level) => level.in_transit),
    lowStockLevel: byLocation((level) => level.low_stock_level),
  };
}

export type StockChangeRow = Omit<
  Tables<"stock_changes">,
  "variant_id" | "changed_by"
>;

export function toStockChange(row: StockChangeRow): StockChange {
  if (!isStockChangeReason(row.reason)) {
    throw new ValidationError(`The reason "${row.reason}" is not valid.`);
  }

  return {
    id: row.id,
    locationId: row.location_id,
    quantity: row.quantity,
    onHandAfter: row.on_hand_after,
    reason: row.reason,
    note: row.note,
    changedBy: row.changed_by_name,
    changedAt: new Date(row.changed_at),
  };
}
