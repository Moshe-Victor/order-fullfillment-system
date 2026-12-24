import type { ItemChoice } from "@/modules/orders/application/dtos/order-form.dto";
import type {
  OrderMethod,
  OrderTotals,
} from "@/modules/orders/domain/order-totals";
import type { AddressInput } from "@/shared/domain/address";

// Later stages add the other statuses.
export type OrderStatus = "draft";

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
  // A draft's prices are the current ones.
  lines: OrderLine[];
  createdBy: string;
  createdAt: Date;
}

export interface OrderDetails extends OrderRecord {
  totals: OrderTotals;
}
