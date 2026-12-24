import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/infrastructure/supabase/database.types";
import {
  toStockChange,
  toStockItem,
} from "@/modules/inventory/adapters/mappers/stock.mapper";
import type { StockChange } from "@/modules/inventory/application/dtos/stock-change.dto";
import type { StockItem } from "@/modules/inventory/application/dtos/stock-item.dto";
import type { StockRepository } from "@/modules/inventory/application/ports/stock.repository";
import type { StockAdjustment } from "@/modules/inventory/domain/entities/stock-adjustment.entity";
import { StockLevel } from "@/modules/inventory/domain/entities/stock-level.entity";
import {
  ConflictError,
  NotFoundError,
} from "@/shared/domain/errors/domain.errors";

const itemColumns =
  "id, product_id, code, size, colour, products (name), stock_levels (location_id, on_hand, reserved, requested, in_transit, low_stock_level)";

// Supabase sends at most 1,000 rows at a time, so a long list is read in pages.
const pageSize = 1000;

// PostgreSQL's code for "a check failed", which is how the database refuses stock below zero, or below
// what is set aside.
const checkFailed = "23514";

// Reads stock from Supabase, and saves adjustments to it.
export class SupabaseStockRepository implements StockRepository {
  private readonly supabase: SupabaseClient<Database>;

  constructor(supabase: SupabaseClient<Database>) {
    this.supabase = supabase;
  }

  async findAllItems(): Promise<StockItem[]> {
    const items: StockItem[] = [];

    for (;;) {
      const { data, error } = await this.supabase
        .from("product_variants")
        .select(itemColumns)
        .order("id")
        .range(items.length, items.length + pageSize - 1);

      if (error) {
        throw new Error(`Couldn't read the stock: ${error.message}`, {
          cause: error,
        });
      }

      items.push(...data.map(toStockItem));
      if (data.length < pageSize) return items;
    }
  }

  async findItem(variantId: string): Promise<StockItem | null> {
    const { data, error } = await this.supabase
      .from("product_variants")
      .select(itemColumns)
      .eq("id", variantId)
      .maybeSingle();

    if (error) {
      throw new Error(`Couldn't read the item's stock: ${error.message}`, {
        cause: error,
      });
    }

    return data && toStockItem(data);
  }

  async findLevel(
    variantId: string,
    locationId: string,
  ): Promise<StockLevel | null> {
    const { data, error } = await this.supabase
      .from("stock_levels")
      .select("on_hand, reserved")
      .eq("variant_id", variantId)
      .eq("location_id", locationId)
      .maybeSingle();

    if (error) {
      throw new Error(`Couldn't read the stock number: ${error.message}`, {
        cause: error,
      });
    }

    return (
      data &&
      StockLevel.create({
        variantId,
        locationId,
        onHand: data.on_hand,
        reserved: data.reserved,
      })
    );
  }

  async findHistory(variantId: string, limit: number): Promise<StockChange[]> {
    const { data, error } = await this.supabase
      .from("stock_changes")
      .select(
        "id, location_id, quantity, on_hand_after, reason, note, changed_by_name, changed_at",
      )
      .eq("variant_id", variantId)
      .order("changed_at", { ascending: false })
      .order("id")
      .limit(limit);

    if (error) {
      throw new Error(`Couldn't read the stock history: ${error.message}`, {
        cause: error,
      });
    }

    return data.map(toStockChange);
  }

  async saveAdjustment(adjustment: StockAdjustment): Promise<number> {
    const { variantId, locationId, quantity, reason, note } = adjustment;

    // The database changes the stock number itself when a row is added to the history.
    const { data, error } = await this.supabase
      .from("stock_changes")
      .insert({
        variant_id: variantId,
        location_id: locationId,
        quantity,
        reason,
        note,
      })
      .select("on_hand_after")
      .single();

    if (error?.code === checkFailed) {
      throw new ConflictError(
        "Someone else has just changed this stock, and there isn't enough left. Check the number and try again.",
      );
    }
    if (error) {
      throw new Error(`Couldn't save the adjustment: ${error.message}`, {
        cause: error,
      });
    }

    return data.on_hand_after;
  }

  async saveLowStockLevel(
    variantId: string,
    locationId: string,
    level: number,
  ): Promise<void> {
    const { data, error } = await this.supabase
      .from("stock_levels")
      .update({ low_stock_level: level })
      .eq("variant_id", variantId)
      .eq("location_id", locationId)
      .select("variant_id");

    if (error) {
      throw new Error(`Couldn't save the low-stock level: ${error.message}`, {
        cause: error,
      });
    }
    if (data.length === 0) {
      throw new NotFoundError("That item or location doesn't exist.");
    }
  }
}
