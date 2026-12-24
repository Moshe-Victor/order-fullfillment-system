import type { StockItem } from "@/modules/inventory/application/dtos/stock-item.dto";

// One size and colour that is running low in one location. It's plain data, so a page can send it to
// the browser.
export interface LowStockItem extends Pick<
  StockItem,
  "variantId" | "productName" | "colour" | "size" | "code"
> {
  locationId: string;
  available: number;
  lowStockLevel: number;
  // Already asked for, so nobody needs to ask again.
  requested: number;
  inTransit: number;
}
