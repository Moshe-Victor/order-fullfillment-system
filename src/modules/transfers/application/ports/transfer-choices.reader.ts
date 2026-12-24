import type {
  ItemChoice,
  LocationChoice,
} from "@/modules/transfers/application/dtos/transfer-form.dto";

// What transfers need to know about locations, products and stock, which other modules look after.
export interface TransferChoicesReader {
  findLocations(): Promise<LocationChoice[]>;
  findItems(): Promise<ItemChoice[]>;
  // How many of each item one location can spare, by variant id. An item it doesn't stock is left
  // out.
  findAvailable(
    locationId: string,
    variantIds: string[],
  ): Promise<Record<string, number>>;
}
