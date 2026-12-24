import type { Tables } from "@/infrastructure/supabase/database.types";
import type {
  OrderLine,
  OrderRecord,
  OrderStatus,
} from "@/modules/orders/application/dtos/order-details.dto";
import type {
  CustomerChoice,
  ItemChoice,
  LocationChoice,
} from "@/modules/orders/application/dtos/order-form.dto";
import type { OrderListRecord } from "@/modules/orders/application/dtos/order-summary.dto";
import type { OrderMethod } from "@/modules/orders/domain/order-totals";
import type { AddressInput } from "@/shared/domain/address";
import { ValidationError } from "@/shared/domain/errors/domain.errors";
import { isSize } from "@/shared/domain/sizes";

function toMethod(value: string): OrderMethod {
  if (value !== "delivery" && value !== "collection") {
    throw new ValidationError(`The order method "${value}" is not valid.`);
  }
  return value;
}

function toStatus(value: string): OrderStatus {
  if (value !== "draft") {
    throw new ValidationError(`The order status "${value}" is not valid.`);
  }
  return value;
}

type AddressRow = Pick<
  Tables<"orders">,
  "address_line1" | "address_line2" | "town" | "postcode"
>;

// The database always holds a whole address or none.
function toAddress(row: AddressRow): AddressInput | null {
  const { address_line1, address_line2, town, postcode } = row;

  return address_line1 && town && postcode
    ? { line1: address_line1, line2: address_line2, town, postcode }
    : null;
}

export type ItemRow = Omit<Tables<"product_variants">, "product_id"> & {
  products: Pick<Tables<"products">, "name" | "price_pence">;
};

export function toItemChoice(row: ItemRow): ItemChoice {
  if (!isSize(row.size)) {
    throw new ValidationError(`The size "${row.size}" is not valid.`);
  }

  return {
    variantId: row.id,
    productName: row.products.name,
    colour: row.colour,
    size: row.size,
    code: row.code,
    unitPricePence: row.products.price_pence,
  };
}

export function toCustomerChoice(row: Tables<"customers">): CustomerChoice {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    address: toAddress(row),
  };
}

export function toLocationChoice(row: Tables<"locations">): LocationChoice {
  if (row.kind !== "warehouse" && row.kind !== "shop") {
    throw new ValidationError(`The location kind "${row.kind}" is not valid.`);
  }

  return { id: row.id, name: row.name, kind: row.kind };
}

export type OrderRow = Omit<
  Tables<"orders">,
  "customer_id" | "sending_location_id" | "created_by"
> & {
  customers: Pick<Tables<"customers">, "id" | "name">;
  locations: Pick<Tables<"locations">, "id" | "name">;
  order_items: { quantity: number; product_variants: ItemRow }[];
};

export function toOrderRecord(row: OrderRow): OrderRecord {
  return {
    id: row.id,
    number: row.number,
    version: row.version,
    status: toStatus(row.status),
    customer: row.customers,
    method: toMethod(row.method),
    sendingLocation: row.locations,
    address: toAddress(row),
    lines: row.order_items.map(({ quantity, product_variants }): OrderLine => ({
      ...toItemChoice(product_variants),
      quantity,
    })),
    createdBy: row.created_by_name,
    createdAt: new Date(row.created_at),
  };
}

export type OrderListRow = Pick<
  Tables<"orders">,
  "id" | "number" | "status" | "method" | "created_at"
> & {
  customers: Pick<Tables<"customers">, "name">;
  order_items: {
    quantity: number;
    product_variants: { products: Pick<Tables<"products">, "price_pence"> };
  }[];
};

export function toOrderListRecord(row: OrderListRow): OrderListRecord {
  return {
    id: row.id,
    number: row.number,
    status: toStatus(row.status),
    customerName: row.customers.name,
    method: toMethod(row.method),
    createdAt: new Date(row.created_at),
    lines: row.order_items.map(({ quantity, product_variants }) => ({
      unitPricePence: product_variants.products.price_pence,
      quantity,
    })),
  };
}
