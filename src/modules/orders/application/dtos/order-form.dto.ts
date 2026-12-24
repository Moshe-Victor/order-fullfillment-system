import type { OrderItem } from "@/modules/orders/domain/entities/draft-order.entity";
import type { OrderMethod } from "@/modules/orders/domain/order-totals";
import type { AddressInput } from "@/shared/domain/address";
import type { Size } from "@/shared/domain/sizes";

// What someone fills in to create or edit an order.
export interface OrderInput {
  customerId: string;
  method: OrderMethod;
  sendingLocationId: string;
  // Ignored for a collection.
  address: AddressInput;
  items: OrderItem[];
}

export interface CustomerChoice {
  id: string;
  name: string;
  email: string;
  phone: string;
  // Null when the customer has no address.
  address: AddressInput | null;
}

export interface LocationChoice {
  id: string;
  name: string;
  kind: "warehouse" | "shop";
}

// One size and colour that can be added to an order.
export interface ItemChoice {
  variantId: string;
  productName: string;
  colour: string;
  size: Size;
  code: string;
  unitPricePence: number;
}

// Everything the order form offers. It's plain data, so a page can send it to the browser.
export interface OrderChoices {
  customers: CustomerChoice[];
  // Warehouses first, then shops.
  locations: LocationChoice[];
  items: ItemChoice[];
}
