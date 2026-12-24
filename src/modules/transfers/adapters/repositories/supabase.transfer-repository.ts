import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/infrastructure/supabase/database.types";
import {
  toTransferDetails,
  toTransferSummary,
} from "@/modules/transfers/adapters/mappers/transfer.mapper";
import type { TransferDetails } from "@/modules/transfers/application/dtos/transfer-details.dto";
import type { TransferSummary } from "@/modules/transfers/application/dtos/transfer-summary.dto";
import type { TransferRepository } from "@/modules/transfers/application/ports/transfer.repository";
import type { TransferRequest } from "@/modules/transfers/domain/entities/transfer-request.entity";
import type { CountedItem } from "@/modules/transfers/domain/transfer-count";
import {
  ConflictError,
  NotFoundError,
} from "@/shared/domain/errors/domain.errors";

const listColumns =
  "id, number, status, reason, needs_check, from:locations!transfers_from_location_id_fkey (name), to:locations!transfers_to_location_id_fkey (name), orders (number), transfer_items (quantity, received_quantity), transfer_steps (done_at)";

const transferColumns =
  "id, number, status, reason, needs_check, from:locations!transfers_from_location_id_fkey (id, name), to:locations!transfers_to_location_id_fkey (id, name), orders (id, number, status), transfer_items (quantity, received_quantity, product_variants (id, code, size, colour, products (name))), transfer_steps (step, done_by_name, done_at)";

// Supabase sends at most 1,000 rows at a time, so a long list is read in pages.
const pageSize = 1000;

// PostgreSQL's code for "this points to something that isn't there".
const pointsToNothing = "23503";

// PostgreSQL's code for "a check failed", which is how the database refuses to promise stock that
// isn't available.
const checkFailed = "23514";

const changedByOthers =
  "Someone else has just changed this transfer. Check its status before you carry on.";

// Reads transfers from Supabase, and moves them on. The database moves the stock itself: see
// move_transfer in the migrations.
export class SupabaseTransferRepository implements TransferRepository {
  private readonly supabase: SupabaseClient<Database>;

  constructor(supabase: SupabaseClient<Database>) {
    this.supabase = supabase;
  }

  async findAll(): Promise<TransferSummary[]> {
    const transfers: TransferSummary[] = [];

    for (;;) {
      const { data, error } = await this.supabase
        .from("transfers")
        .select(listColumns)
        .eq("transfer_steps.step", "requested")
        .order("number", { ascending: false })
        .range(transfers.length, transfers.length + pageSize - 1);

      if (error) {
        throw new Error(`Couldn't read the transfers: ${error.message}`, {
          cause: error,
        });
      }

      transfers.push(...data.map(toTransferSummary));
      if (data.length < pageSize) return transfers;
    }
  }

  async findById(id: string): Promise<TransferDetails | null> {
    const { data, error } = await this.supabase
      .from("transfers")
      .select(transferColumns)
      .eq("id", id)
      .maybeSingle();

    if (error) {
      throw new Error(`Couldn't read the transfer: ${error.message}`, {
        cause: error,
      });
    }

    return data && toTransferDetails(data);
  }

  async add(request: TransferRequest): Promise<void> {
    const { error } = await this.supabase.rpc("request_transfer", {
      id: request.id,
      from_location_id: request.fromLocationId,
      to_location_id: request.toLocationId,
      reason: request.reason,
      items: toItemRows(request.items),
    });

    if (error?.code === checkFailed) {
      throw new ConflictError(
        "Someone else has just taken some of this stock, and there isn't enough left. Nothing was set aside for this transfer.",
      );
    }
    if (error?.code === pointsToNothing) {
      throw new NotFoundError(
        "One of the items or locations doesn't exist any more.",
      );
    }
    if (error) {
      throw new Error(`Couldn't request the transfer: ${error.message}`, {
        cause: error,
      });
    }
  }

  async send(id: string): Promise<void> {
    await this.changeRequested(id, "sent");
  }

  async cancel(id: string): Promise<void> {
    await this.changeRequested(id, "cancelled");
  }

  async receive(id: string, counted: CountedItem[]): Promise<void> {
    const { data: received, error } = await this.supabase.rpc(
      "receive_transfer",
      { id, items: toItemRows(counted) },
    );

    if (error) {
      throw new Error(`Couldn't receive the transfer: ${error.message}`, {
        cause: error,
      });
    }
    if (!received) throw new ConflictError(changedByOthers);
  }

  async markChecked(id: string): Promise<void> {
    const { data, error } = await this.supabase
      .from("transfers")
      .update({ needs_check: false })
      .eq("id", id)
      .eq("needs_check", true)
      .select("id");

    if (error) {
      throw new Error(
        `Couldn't mark the transfer as checked: ${error.message}`,
        { cause: error },
      );
    }
    if (data.length === 0) throw new ConflictError(changedByOthers);
  }

  // Only changes a transfer that's still waiting to be sent, so two people can't both move it on.
  private async changeRequested(id: string, status: "sent" | "cancelled") {
    const { data, error } = await this.supabase
      .from("transfers")
      .update({ status })
      .eq("id", id)
      .eq("status", "requested")
      .select("id");

    if (error) {
      throw new Error(
        `Couldn't change the transfer's status: ${error.message}`,
        { cause: error },
      );
    }
    if (data.length === 0) throw new ConflictError(changedByOthers);
  }
}

function toItemRows(items: readonly CountedItem[]) {
  return items.map(({ variantId, quantity }) => ({
    variant_id: variantId,
    quantity,
  }));
}
