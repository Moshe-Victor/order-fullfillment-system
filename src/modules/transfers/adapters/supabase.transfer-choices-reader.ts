import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/infrastructure/supabase/database.types";
import {
  toItemChoice,
  toLocationChoice,
} from "@/modules/transfers/adapters/mappers/transfer.mapper";
import type {
  ItemChoice,
  LocationChoice,
} from "@/modules/transfers/application/dtos/transfer-form.dto";
import type { TransferChoicesReader } from "@/modules/transfers/application/ports/transfer-choices.reader";

// Supabase sends at most 1,000 rows at a time, so a long list is read in pages.
const pageSize = 1000;

// Reads what the transfer form offers from Supabase.
export class SupabaseTransferChoicesReader implements TransferChoicesReader {
  private readonly supabase: SupabaseClient<Database>;

  constructor(supabase: SupabaseClient<Database>) {
    this.supabase = supabase;
  }

  async findLocations(): Promise<LocationChoice[]> {
    const { data, error } = await this.supabase
      .from("locations")
      .select("id, name, kind");

    if (error) {
      throw new Error(`Couldn't read the locations: ${error.message}`, {
        cause: error,
      });
    }

    return data.map(toLocationChoice);
  }

  async findItems(): Promise<ItemChoice[]> {
    const items: ItemChoice[] = [];

    for (;;) {
      const { data, error } = await this.supabase
        .from("product_variants")
        .select(
          "id, code, size, colour, products (name), stock_levels (location_id, on_hand, reserved)",
        )
        .order("id")
        .range(items.length, items.length + pageSize - 1);

      if (error) {
        throw new Error(`Couldn't read the items: ${error.message}`, {
          cause: error,
        });
      }

      items.push(...data.map(toItemChoice));
      if (data.length < pageSize) return items;
    }
  }

  async findAvailable(locationId: string, variantIds: string[]) {
    // A transfer has at most 100 items, so one read is enough.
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
