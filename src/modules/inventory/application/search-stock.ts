import type { StockItem } from "@/modules/inventory/application/dtos/stock-item.dto";
import { searchByWords } from "@/shared/domain/search";

// Finds stock by product name, colour, size or code.
export function searchStock(items: StockItem[], search: string): StockItem[] {
  return searchByWords(items, search, ({ productName, colour, size, code }) => [
    productName,
    colour,
    size,
    code,
  ]);
}
