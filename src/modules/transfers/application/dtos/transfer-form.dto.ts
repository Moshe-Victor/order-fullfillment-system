import type { TransferItem } from "@/modules/transfers/domain/entities/transfer-request.entity";
import type { Size } from "@/shared/domain/sizes";

// What someone fills in to request a transfer.
export interface TransferInput {
  fromLocationId: string;
  toLocationId: string;
  reason: string;
  items: TransferItem[];
}

export interface LocationChoice {
  id: string;
  name: string;
  kind: "warehouse" | "shop";
}

// One size and colour that can be moved.
export interface ItemChoice {
  variantId: string;
  productName: string;
  colour: string;
  size: Size;
  code: string;
  // How many each location can spare, by the location's id.
  available: Record<string, number>;
}

// Everything the transfer form offers. It's plain data, so a page can send it to the browser.
export interface TransferChoices {
  // Warehouses first, then shops.
  locations: LocationChoice[];
  items: ItemChoice[];
}
