import type { Tables } from "@/infrastructure/supabase/database.types";
import { Product } from "@/modules/products/domain/entities/product.entity";
import { ProductVariant } from "@/modules/products/domain/entities/product-variant.entity";

export type ProductRow = Tables<"products"> & {
  product_variants: Omit<Tables<"product_variants">, "product_id">[];
};

// Turns a database row into a product with its variants, checking them on the way.
export function toProduct(row: ProductRow): Product {
  return Product.create({
    id: row.id,
    name: row.name,
    category: row.category,
    pricePence: row.price_pence,
    variants: row.product_variants.map((variant) =>
      ProductVariant.create(variant),
    ),
  });
}
