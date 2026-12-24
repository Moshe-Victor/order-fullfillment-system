import type { ItemChoice } from "@/modules/orders/application/dtos/order-form.dto";
import type {
  OrderMethod,
  OrderTotals,
} from "@/modules/orders/domain/order-totals";
import type { OrderStatus } from "@/modules/orders/domain/order-status";
import type { AddressInput } from "@/shared/domain/address";

export interface OrderLine extends ItemChoice {
  quantity: number;
}

// An order as it's stored, with the names a page needs to show it.
export interface OrderRecord {
  id: string;
  // The number people use, such as 1001.
  number: number;
  // Goes up on every save. See OrderRepository.
  version: number;
  status: OrderStatus;
  customer: { id: string; name: string };
  method: OrderMethod;
  sendingLocation: { id: string; name: string };
  // Null for a collection.
  address: AddressInput | null;
  // A draft's prices are the current ones. They're fixed when it's confirmed.
  lines: OrderLine[];
  createdBy: string;
  createdAt: Date;
  // Null while it's a draft.
  confirmed: { by: string; at: Date } | null;
}

export interface OrderDetails extends OrderRecord {
  totals: OrderTotals;
  // How many of each item the sending location can still promise, by variant id. Null once the
  // order is confirmed, because its items are already set aside.
  available: Record<string, number> | null;
}
