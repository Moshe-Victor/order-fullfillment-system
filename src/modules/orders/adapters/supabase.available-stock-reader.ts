import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/infrastructure/supabase/database.types";
import { toLocationChoice } from "@/modules/orders/adapters/mappers/order.mapper";
import type { AvailableStockReader } from "@/modules/orders/application/ports/available-stock.reader";

// Reads from Supabase how many of each item can still be promised.
export class SupabaseAvailableStockReader implements AvailableStockReader {
  private readonly supabase: SupabaseClient<Database>;

  constructor(supabase: SupabaseClient<Database>) {
    this.supabase = supabase;
  }

  async findAvailable(variantIds: string[]) {
    const { data, error } = await this.supabase
      .from("locations")
      .select("id, name, kind, stock_levels (variant_id, on_hand, reserved)")
      // An order has at most 100 items, so one read is enough.
      .in("stock_levels.variant_id", variantIds);

    if (error) {
      throw new Error(`Couldn't read the available stock: ${error.message}`, {
        cause: error,
      });
    }

    return data.map(({ stock_levels, ...location }) => ({
      ...toLocationChoice(location),
      available: Object.fromEntries(
        stock_levels.map(({ variant_id, on_hand, reserved }) => [
          variant_id,
          on_hand - reserved,
        ]),
      ),
    }));
  }
}
