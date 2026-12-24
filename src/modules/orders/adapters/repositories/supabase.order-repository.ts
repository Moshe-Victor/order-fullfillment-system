import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/infrastructure/supabase/database.types";
import {
  toOrderListRecord,
  toOrderRecord,
} from "@/modules/orders/adapters/mappers/order.mapper";
import type { OrderRecord } from "@/modules/orders/application/dtos/order-details.dto";
import type { OrderListRecord } from "@/modules/orders/application/dtos/order-summary.dto";
import type { OrderRepository } from "@/modules/orders/application/ports/order.repository";
import type { DraftOrder } from "@/modules/orders/domain/entities/draft-order.entity";
import type { Supply } from "@/modules/orders/domain/order-supply";
import type { FulfilmentStep } from "@/modules/orders/domain/order-progress";
import {
  ConflictError,
  NotFoundError,
} from "@/shared/domain/errors/domain.errors";

const listColumns =
  "id, number, status, method, created_at, customer_name, customers (name), locations (name), order_items (variant_id, quantity, reserved_quantity, missing_quantity, unit_price_pence, product_variants (products (price_pence))), order_status_changes (status, changed_at), transfers (status, transfer_items (variant_id, quantity))";

const orderColumns =
  "id, number, version, status, method, address_line1, address_line2, town, postcode, created_by_name, created_at, customer_id, customer_name, customers (name), locations (id, name), order_items (variant_id, quantity, reserved_quantity, missing_quantity, unit_price_pence, product_variants (id, code, size, colour, products (name, price_pence))), order_status_changes (status, changed_by_name, changed_at), transfers (id, number, status, from:locations!transfers_from_location_id_fkey (name), transfer_items (variant_id, quantity, received_quantity))";

// Supabase sends at most 1,000 rows at a time, so a long list is read in pages.
const pageSize = 1000;

// PostgreSQL's code for "this points to something that isn't there".
const pointsToNothing = "23503";

// PostgreSQL's code for "a check failed", which is how the database refuses to promise stock that
// isn't available.
const checkFailed = "23514";

// Our own code, from confirm_order in the migrations.
const priceChanged = "PRICE";

const changedByOthers =
  "Someone else has changed this order since you opened it. Open it again to see their changes, then make yours.";

// Reads orders from Supabase, saves drafts and changes their status.
export class SupabaseOrderRepository implements OrderRepository {
  private readonly supabase: SupabaseClient<Database>;

  constructor(supabase: SupabaseClient<Database>) {
    this.supabase = supabase;
  }

  async findAll(customerId?: string): Promise<OrderListRecord[]> {
    const orders: OrderListRecord[] = [];

    for (;;) {
      let query = this.supabase.from("orders").select(listColumns);
      if (customerId) query = query.eq("customer_id", customerId);

      const { data, error } = await query
        .order("number", { ascending: false })
        .range(orders.length, orders.length + pageSize - 1);

      if (error) {
        throw new Error(`Couldn't read the orders: ${error.message}`, {
          cause: error,
        });
      }

      orders.push(...data.map(toOrderListRecord));
      if (data.length < pageSize) return orders;
    }
  }

  async findById(id: string): Promise<OrderRecord | null> {
    const { data, error } = await this.supabase
      .from("orders")
      .select(orderColumns)
      .eq("id", id)
      .maybeSingle();

    if (error) {
      throw new Error(`Couldn't read the order: ${error.message}`, {
        cause: error,
      });
    }

    return data && toOrderRecord(data);
  }

  async add(order: DraftOrder): Promise<void> {
    // The database reads 0 as "this order is new".
    await this.saveDraft(order, 0);
  }

  async save(order: DraftOrder, version: number): Promise<void> {
    const saved = await this.saveDraft(order, version);

    if (!saved) throw new ConflictError(changedByOthers);
  }

  async confirm(id: string, version: number, itemsPence: number) {
    const { data: confirmed, error } = await this.supabase.rpc(
      "confirm_order",
      { id, version, items_pence: itemsPence },
    );

    if (error?.code === checkFailed) {
      throw new ConflictError(
        "Someone else has just taken some of this stock, and there isn't enough left. Nothing was set aside for this order.",
      );
    }
    if (error?.code === priceChanged) {
      throw new ConflictError(
        "A price has just changed. Check the new total, then confirm the order again.",
      );
    }
    if (error) {
      throw new Error(`Couldn't confirm the order: ${error.message}`, {
        cause: error,
      });
    }
    if (!confirmed) throw new ConflictError(changedByOthers);
  }

  async changeStatus(
    id: string,
    version: number,
    status: FulfilmentStep | "cancelled",
  ) {
    // The database does the rest when the status changes. See move_order in the migrations.
    const { data, error } = await this.supabase
      .from("orders")
      .update({ status })
      .eq("id", id)
      .eq("version", version)
      .select("id");

    if (error) {
      throw new Error(`Couldn't change the order's status: ${error.message}`, {
        cause: error,
      });
    }
    if (data.length === 0) throw new ConflictError(changedByOthers);
  }

  async reportMissing(
    id: string,
    version: number,
    missing: { variantId: string; quantity: number }[],
  ) {
    const { data: saved, error } = await this.supabase.rpc(
      "report_missing_items",
      {
        id,
        version,
        items: missing.map(({ variantId, quantity }) => ({
          variant_id: variantId,
          quantity,
        })),
      },
    );

    if (error) {
      throw new Error(`Couldn't save the missing items: ${error.message}`, {
        cause: error,
      });
    }
    if (!saved) throw new ConflictError(changedByOthers);
  }

  async replaceMissing(id: string, version: number, supplies: Supply[]) {
    const { data: saved, error } = await this.supabase.rpc(
      "replace_missing_items",
      {
        id,
        version,
        supplies: supplies.map(({ variantId, fromLocationId, quantity }) => ({
          variant_id: variantId,
          from_location_id: fromLocationId,
          quantity,
        })),
      },
    );

    if (error?.code === checkFailed) {
      throw new ConflictError(
        "Someone else has just taken some of this stock, or the order needs fewer now. Check the numbers, then choose again.",
      );
    }
    if (error) {
      throw new Error(`Couldn't replace the missing items: ${error.message}`, {
        cause: error,
      });
    }
    if (!saved) throw new ConflictError(changedByOthers);
  }

  private async saveDraft(order: DraftOrder, version: number) {
    const { address } = order;

    const { data, error } = await this.supabase.rpc("save_draft_order", {
      id: order.id,
      version,
      customer_id: order.customerId,
      method: order.method,
      sending_location_id: order.sendingLocationId,
      items: order.items.map(({ variantId, quantity }) => ({
        variant_id: variantId,
        quantity,
      })),
      ...(address && {
        address_line1: address.line1,
        address_line2: address.line2,
        town: address.town,
        postcode: address.postcode,
      }),
    });

    if (error?.code === pointsToNothing) {
      throw new NotFoundError(
        "That customer or one of the items doesn't exist any more.",
      );
    }
    if (error) {
      throw new Error(`Couldn't save the order: ${error.message}`, {
        cause: error,
      });
    }

    return data;
  }
}
