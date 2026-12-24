import type { OrderRecord } from "@/modules/orders/application/dtos/order-details.dto";
import type { OrderListRecord } from "@/modules/orders/application/dtos/order-summary.dto";
import type { DraftOrder } from "@/modules/orders/domain/entities/draft-order.entity";
import type { Supply } from "@/modules/orders/domain/order-supply";
import type { FulfilmentStep } from "@/modules/orders/domain/order-progress";

// What the use cases need from wherever orders are stored.
export interface OrderRepository {
  // Newest first. Give a customer's id to see only their orders.
  findAll(customerId?: string): Promise<OrderListRecord[]>;
  findById(id: string): Promise<OrderRecord | null>;
  add(order: DraftOrder): Promise<void>;
  // `version` is the one that was opened for editing. Throws a ConflictError if someone else has
  // saved the order since then, so nobody's changes are lost.
  save(order: DraftOrder, version: number): Promise<void>;
  // Fixes the prices, sets the stock aside and records who did it, all in one step. Items that are
  // somewhere else are set aside there, with a transfer to bring them over. `itemsPence` is what the
  // items add up to. Throws a ConflictError, and changes nothing, if someone else has
  // changed the order, a price or the stock in the meantime.
  confirm(id: string, version: number, itemsPence: number): Promise<void>;
  // Moves an order on after it's confirmed, or cancels it. In the same step it records who did it and
  // takes the items off the stock when they leave. Cancelling frees them, and cancels any transfer that
  // hasn't been sent. Throws a
  // ConflictError, and changes nothing, if someone else has changed the order since `version`.
  changeStatus(
    id: string,
    version: number,
    status: FulfilmentStep | "cancelled",
  ): Promise<void>;
  // Records how many of each item staff can't find. An empty list means they've turned up. Throws a
  // ConflictError, and changes nothing, if someone else has changed the order since `version`.
  reportMissing(
    id: string,
    version: number,
    missing: { variantId: string; quantity: number }[],
  ): Promise<void>;
  // Takes missing items off the stock, and gets others from the locations in `supplies`. Throws a
  // ConflictError, and changes nothing, if someone else has changed the order or the stock.
  replaceMissing(
    id: string,
    version: number,
    supplies: Supply[],
  ): Promise<void>;
}
