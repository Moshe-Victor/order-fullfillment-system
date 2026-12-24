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
  // How many of those are set aside for confirmed orders and requested transfers.
  reserved: Record<string, number>;
  // How many each location has asked for that haven't been sent yet.
  requested: Record<string, number>;
  // How many are on their way to each location.
  inTransit: Record<string, number>;
  // It's low when the available number falls to this.
  lowStockLevel: Record<string, number>;
}
