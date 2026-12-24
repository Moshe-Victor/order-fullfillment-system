// What orders need to know about stock, which another module looks after.
export interface AvailableStockReader {
  // How many of each item one location can still promise, by variant id. An item it doesn't stock
  // is left out.
  findAvailable(
    locationId: string,
    variantIds: string[],
  ): Promise<Record<string, number>>;
}
