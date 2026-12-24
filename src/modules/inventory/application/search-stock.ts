import type { StockItem } from "@/modules/inventory/application/dtos/stock-item.dto";
import { searchByWords } from "@/shared/domain/search";

// Finds stock by product name, colour, size or code.
export function searchStock<
  Item extends Pick<StockItem, "productName" | "colour" | "size" | "code">,
>(items: Item[], search: string): Item[] {
  return searchByWords(items, search, ({ productName, colour, size, code }) => [
    productName,
    colour,
    size,
    code,
  ]);
}
