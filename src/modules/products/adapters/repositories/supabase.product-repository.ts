import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/infrastructure/supabase/database.types";
import { toProduct } from "@/modules/products/adapters/mappers/product.mapper";
import type { ProductRepository } from "@/modules/products/application/ports/product.repository";
import type { Product } from "@/modules/products/domain/entities/product.entity";

const productColumns =
  "id, name, category, price_pence, product_variants (id, code, size, colour)";

// Supabase sends at most 1,000 rows at a time, so a long list is read in pages.
const pageSize = 1000;

// Reads products from Supabase, and saves their prices.
export class SupabaseProductRepository implements ProductRepository {
  private readonly supabase: SupabaseClient<Database>;

  constructor(supabase: SupabaseClient<Database>) {
    this.supabase = supabase;
  }

  async findAll(): Promise<Product[]> {
    const products: Product[] = [];

    for (;;) {
      const { data, error } = await this.supabase
        .from("products")
        .select(productColumns)
        .order("id")
        .range(products.length, products.length + pageSize - 1);

      if (error) {
        throw new Error(`Couldn't read the products: ${error.message}`, {
          cause: error,
        });
      }

      products.push(...data.map(toProduct));
      if (data.length < pageSize) return products;
    }
  }

  async findById(id: string): Promise<Product | null> {
    const { data, error } = await this.supabase
      .from("products")
      .select(productColumns)
      .eq("id", id)
      .maybeSingle();

    if (error) {
      throw new Error(`Couldn't read the product: ${error.message}`, {
        cause: error,
      });
    }

    return data && toProduct(data);
  }

  async savePrice(product: Product): Promise<void> {
    const { data, error } = await this.supabase
      .from("products")
      .update({ price_pence: product.pricePence })
      .eq("id", product.id)
      .select("id");

    if (error) {
      throw new Error(`Couldn't save the price: ${error.message}`, {
        cause: error,
      });
    }
    // The database's rules skip the change, without an error, for anyone who isn't a manager.
    if (data.length === 0) {
      throw new Error("Couldn't save the price: the database didn't allow it.");
    }
  }
}
