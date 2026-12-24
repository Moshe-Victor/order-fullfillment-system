import type { PostgrestError, SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/infrastructure/supabase/database.types";
import {
  toCustomerChoice,
  toItemChoice,
  toLocationChoice,
} from "@/modules/orders/adapters/mappers/order.mapper";
import type {
  CustomerChoice,
  ItemChoice,
  LocationChoice,
} from "@/modules/orders/application/dtos/order-form.dto";
import type { OrderChoicesReader } from "@/modules/orders/application/ports/order-choices.reader";

// Supabase sends at most 1,000 rows at a time, so a long list is read in pages.
const pageSize = 1000;

async function readAll<Row>(
  what: string,
  readPage: (
    from: number,
    to: number,
  ) => PromiseLike<{ data: Row[] | null; error: PostgrestError | null }>,
): Promise<Row[]> {
  const rows: Row[] = [];

  for (;;) {
    const { data, error } = await readPage(
      rows.length,
      rows.length + pageSize - 1,
    );

    if (error || !data) {
      throw new Error(`Couldn't read the ${what}: ${error?.message}`, {
        cause: error,
      });
    }

    rows.push(...data);
    if (data.length < pageSize) return rows;
  }
}

// Reads what the order form offers from Supabase.
export class SupabaseOrderChoicesReader implements OrderChoicesReader {
  private readonly supabase: SupabaseClient<Database>;

  constructor(supabase: SupabaseClient<Database>) {
    this.supabase = supabase;
  }

  async findCustomers(): Promise<CustomerChoice[]> {
    const rows = await readAll("customers", (from, to) =>
      this.supabase
        .from("customers")
        .select(
          "id, name, email, phone, address_line1, address_line2, town, postcode",
        )
        .order("id")
        .range(from, to),
    );

    return rows.map(toCustomerChoice);
  }

  async findLocations(): Promise<LocationChoice[]> {
    const rows = await readAll("locations", (from, to) =>
      this.supabase
        .from("locations")
        .select("id, name, kind")
        .order("id")
        .range(from, to),
    );

    return rows.map(toLocationChoice);
  }

  async findItems(): Promise<ItemChoice[]> {
    const rows = await readAll("products", (from, to) =>
      this.supabase
        .from("product_variants")
        .select("id, code, size, colour, products (name, price_pence)")
        .order("id")
        .range(from, to),
    );

    return rows.map(toItemChoice);
  }
}
