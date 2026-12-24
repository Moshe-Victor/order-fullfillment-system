import type { ProductSummary } from "@/modules/products/application/dtos/product-summary.dto";
import { searchByWords } from "@/shared/domain/search";

// Finds products by name, category, colour, size or code.
export function searchProducts(
  products: ProductSummary[],
  search: string,
): ProductSummary[] {
  return searchByWords(
    products,
    search,
    ({ name, category, colours, sizes, codes }) => [
      name,
      category,
      ...colours,
      ...sizes,
      ...codes,
    ],
  );
}
