import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/infrastructure/supabase/database.types";
import type { AvailableStockReader } from "@/modules/orders/application/ports/available-stock.reader";

// Reads from Supabase how many of each item can still be promised.
export class SupabaseAvailableStockReader implements AvailableStockReader {
  private readonly supabase: SupabaseClient<Database>;

  constructor(supabase: SupabaseClient<Database>) {
    this.supabase = supabase;
  }

  async findAvailable(locationId: string, variantIds: string[]) {
    // An order has at most 100 items, so one read is enough.
    const { data, error } = await this.supabase
      .from("stock_levels")
      .select("variant_id, on_hand, reserved")
      .eq("location_id", locationId)
      .in("variant_id", variantIds);

    if (error) {
      throw new Error(`Couldn't read the available stock: ${error.message}`, {
        cause: error,
      });
    }

    return Object.fromEntries(
      data.map(({ variant_id, on_hand, reserved }) => [
        variant_id,
        on_hand - reserved,
      ]),
    );
  }
}
