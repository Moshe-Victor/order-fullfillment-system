import type { Size } from "@/shared/domain/sizes";

// One size and colour of a product, and how many each location has. It's plain data, so a page can
// send it to the browser.
export interface StockItem {
  variantId: string;
  productId: string;
  productName: string;
  colour: string;
  size: Size;
  code: string;
  // How many are in each location, by the location's id.
  onHand: Record<string, number>;
  // How many of those are set aside for confirmed orders, by the location's id.
  reserved: Record<string, number>;
}
