import type { Tables } from "@/infrastructure/supabase/database.types";
import type {
  OrderLine,
  OrderRecord,
} from "@/modules/orders/application/dtos/order-details.dto";
import type {
  CustomerChoice,
  ItemChoice,
  LocationChoice,
} from "@/modules/orders/application/dtos/order-form.dto";
import type { OrderListRecord } from "@/modules/orders/application/dtos/order-summary.dto";
import {
  isOrderStatus,
  type OrderStatus,
} from "@/modules/orders/domain/order-status";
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
  if (!isOrderStatus(value)) {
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

// A draft's customer comes from the customer list. A confirmed order has its own copy of the name,
// because warehouse and shop staff can't read the customer list: `customers` is empty for them.
type CustomerNameRow = Pick<Tables<"orders">, "customer_name"> & {
  customers: Pick<Tables<"customers">, "name"> | null;
};

function toCustomerName(row: CustomerNameRow): string {
  return row.customer_name ?? row.customers?.name ?? "";
}

export type OrderRow = Omit<
  Tables<"orders">,
  "sending_location_id" | "created_by"
> &
  CustomerNameRow & {
    locations: Pick<Tables<"locations">, "id" | "name">;
    order_items: {
      quantity: number;
      unit_price_pence: number | null;
      product_variants: ItemRow;
    }[];
    order_status_changes: Pick<
      Tables<"order_status_changes">,
      "status" | "changed_by_name" | "changed_at"
    >[];
  };

export function toOrderRecord(row: OrderRow): OrderRecord {
  return {
    id: row.id,
    number: row.number,
    version: row.version,
    status: toStatus(row.status),
    customer: { id: row.customer_id, name: toCustomerName(row) },
    method: toMethod(row.method),
    sendingLocation: row.locations,
    address: toAddress(row),
    lines: row.order_items.map((item): OrderLine => {
      const choice = toItemChoice(item.product_variants);

      return {
        ...choice,
        unitPricePence: item.unit_price_pence ?? choice.unitPricePence,
        quantity: item.quantity,
      };
    }),
    createdBy: row.created_by_name,
    createdAt: new Date(row.created_at),
    history: row.order_status_changes
      .map((change) => ({
        status: toStatus(change.status),
        by: change.changed_by_name,
        at: new Date(change.changed_at),
      }))
      .sort((a, b) => a.at.getTime() - b.at.getTime()),
  };
}

export type OrderListRow = Pick<
  Tables<"orders">,
  "id" | "number" | "status" | "method" | "created_at"
> &
  CustomerNameRow & {
    locations: Pick<Tables<"locations">, "name">;
    order_items: {
      quantity: number;
      unit_price_pence: number | null;
      product_variants: { products: Pick<Tables<"products">, "price_pence"> };
    }[];
  };

export function toOrderListRecord(row: OrderListRow): OrderListRecord {
  return {
    id: row.id,
    number: row.number,
    status: toStatus(row.status),
    customerName: toCustomerName(row),
    method: toMethod(row.method),
    sendingLocationName: row.locations.name,
    createdAt: new Date(row.created_at),
    lines: row.order_items.map((item) => ({
      unitPricePence:
        item.unit_price_pence ?? item.product_variants.products.price_pence,
      quantity: item.quantity,
    })),
  };
}
