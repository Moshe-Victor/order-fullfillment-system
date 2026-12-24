import type { LocationStock } from "@/modules/orders/domain/order-supply";

// What orders need to know about stock, which another module looks after.
export interface AvailableStockReader {
  // How many of these items every location can still promise. An item that a location doesn't stock is
  // left out.
  findAvailable(variantIds: string[]): Promise<LocationStock[]>;
}
