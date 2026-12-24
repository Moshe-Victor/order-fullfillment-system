import type { ItemChoice } from "@/modules/orders/application/dtos/order-form.dto";
import type {
  OrderMethod,
  OrderTotals,
} from "@/modules/orders/domain/order-totals";
import type {
  LocationStock,
  SupplyState,
} from "@/modules/orders/domain/order-supply";
import type {
  OrderStatus,
  OrderStep,
} from "@/modules/orders/domain/order-status";
import type { AddressInput } from "@/shared/domain/address";

export interface OrderLine extends ItemChoice {
  quantity: number;
  // These three are 0 for a draft. See SuppliedLine.
  reservedQuantity: number;
  missingQuantity: number;
  comingQuantity: number;
}

// When an order reached a status or had missing items dealt with, and who did it.
export interface OrderHistoryEntry {
  step: OrderStep;
  by: string;
  at: Date;
}

// A transfer that brings some of an order's items to its sending location.
export interface OrderTransfer {
  id: string;
  number: number;
  status: "requested" | "sent" | "received" | "cancelled";
  fromName: string;
  itemCount: number;
  // How many of them never arrived.
  missingCount: number;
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
  // Oldest first. Empty while it's a draft.
  history: OrderHistoryEntry[];
  // Oldest first. Empty if everything was at the sending location.
  transfers: OrderTransfer[];
}

export interface OrderDetails extends OrderRecord {
  totals: OrderTotals;
  supplyState: SupplyState;
  // What each location can still promise. Null unless someone has to decide with it: a draft can be
  // confirmed, or missing items can be replaced.
  stock: LocationStock[] | null;
}
