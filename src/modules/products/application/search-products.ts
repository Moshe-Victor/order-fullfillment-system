import type { ProductSummary } from "@/modules/products/application/dtos/product-summary.dto";

// "T-shirt" can be found as "tshirt", "t" or "shirt", so hyphens don't matter.
function toWords(text: string): string[] {
  return text
    .toLowerCase()
    .split(/\s+/)
    .flatMap((word) => [word.replaceAll("-", ""), ...word.split("-")])
    .filter(Boolean);
}

// Finds the products that match every word typed, in any order. A word can be the start of a name,
// category, colour, size or code. A single letter must match in full, so "M" means the size.
export function searchProducts(
  products: ProductSummary[],
  search: string,
): ProductSummary[] {
  const terms = search
    .toLowerCase()
    .split(/\s+/)
    .map((term) => term.replaceAll("-", ""))
    .filter(Boolean);

  return products.filter(({ name, category, colours, sizes, codes }) => {
    const words = [name, category, ...colours, ...sizes, ...codes].flatMap(
      toWords,
    );

    return terms.every((term) =>
      words.some((word) =>
        term.length === 1 ? word === term : word.startsWith(term),
      ),
    );
  });
}
