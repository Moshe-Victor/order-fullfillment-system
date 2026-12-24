import type { Tables } from "@/infrastructure/supabase/database.types";
import type { TransferDetails } from "@/modules/transfers/application/dtos/transfer-details.dto";
import type {
  ItemChoice,
  LocationChoice,
} from "@/modules/transfers/application/dtos/transfer-form.dto";
import type { TransferSummary } from "@/modules/transfers/application/dtos/transfer-summary.dto";
import { countMissing } from "@/modules/transfers/domain/transfer-count";
import {
  isTransferReason,
  isTransferStatus,
  isTransferStep,
} from "@/modules/transfers/domain/transfer-status";
import { ValidationError } from "@/shared/domain/errors/domain.errors";
import { isSize } from "@/shared/domain/sizes";

type VariantRow = Omit<Tables<"product_variants">, "product_id"> & {
  products: Pick<Tables<"products">, "name">;
};

function toItem(row: VariantRow) {
  if (!isSize(row.size)) {
    throw new ValidationError(`The size "${row.size}" is not valid.`);
  }

  return {
    variantId: row.id,
    productName: row.products.name,
    colour: row.colour,
    size: row.size,
    code: row.code,
  };
}

function toStatusAndReason(row: { status: string; reason: string }) {
  const { status, reason } = row;

  if (!isTransferStatus(status)) {
    throw new ValidationError(`The transfer status "${status}" is not valid.`);
  }
  if (!isTransferReason(reason)) {
    throw new ValidationError(`The transfer reason "${reason}" is not valid.`);
  }

  return { status, reason };
}

export type ItemChoiceRow = VariantRow & {
  stock_levels: Pick<
    Tables<"stock_levels">,
    "location_id" | "on_hand" | "reserved"
  >[];
};

export function toItemChoice(row: ItemChoiceRow): ItemChoice {
  return {
    ...toItem(row),
    available: Object.fromEntries(
      row.stock_levels.map(({ location_id, on_hand, reserved }) => [
        location_id,
        on_hand - reserved,
      ]),
    ),
  };
}

export function toLocationChoice(row: Tables<"locations">): LocationChoice {
  if (row.kind !== "warehouse" && row.kind !== "shop") {
    throw new ValidationError(`The location kind "${row.kind}" is not valid.`);
  }

  return { id: row.id, name: row.name, kind: row.kind };
}

type TransferRow = Pick<
  Tables<"transfers">,
  "id" | "number" | "status" | "reason" | "needs_check"
>;

export type TransferDetailsRow = TransferRow & {
  from: Pick<Tables<"locations">, "id" | "name">;
  to: Pick<Tables<"locations">, "id" | "name">;
  orders: Pick<Tables<"orders">, "id" | "number" | "status"> | null;
  transfer_items: (Pick<
    Tables<"transfer_items">,
    "quantity" | "received_quantity"
  > & { product_variants: VariantRow })[];
  transfer_steps: Pick<
    Tables<"transfer_steps">,
    "step" | "done_by_name" | "done_at"
  >[];
};

export function toTransferDetails(row: TransferDetailsRow): TransferDetails {
  return {
    id: row.id,
    number: row.number,
    ...toStatusAndReason(row),
    from: row.from,
    to: row.to,
    order: row.orders && {
      id: row.orders.id,
      number: row.orders.number,
      isCancelled: row.orders.status === "cancelled",
    },
    needsCheck: row.needs_check,
    lines: row.transfer_items.map((item) => ({
      ...toItem(item.product_variants),
      quantity: item.quantity,
      receivedQuantity: item.received_quantity,
    })),
    history: row.transfer_steps
      .map(({ step, done_by_name, done_at }) => {
        if (!isTransferStep(step)) {
          throw new ValidationError(
            `The transfer step "${step}" is not valid.`,
          );
        }

        return { step, by: done_by_name, at: new Date(done_at) };
      })
      .sort((a, b) => a.at.getTime() - b.at.getTime()),
  };
}

export type TransferSummaryRow = TransferRow & {
  from: Pick<Tables<"locations">, "name">;
  to: Pick<Tables<"locations">, "name">;
  orders: Pick<Tables<"orders">, "number"> | null;
  transfer_items: Pick<
    Tables<"transfer_items">,
    "quantity" | "received_quantity"
  >[];
  // Only the "requested" step.
  transfer_steps: Pick<Tables<"transfer_steps">, "done_at">[];
};

export function toTransferSummary(row: TransferSummaryRow): TransferSummary {
  return {
    id: row.id,
    number: row.number,
    ...toStatusAndReason(row),
    orderNumber: row.orders?.number ?? null,
    fromName: row.from.name,
    toName: row.to.name,
    itemCount: row.transfer_items.reduce(
      (sum, { quantity }) => sum + quantity,
      0,
    ),
    missingCount: countMissing(
      row.transfer_items.map(({ quantity, received_quantity }) => ({
        quantity,
        receivedQuantity: received_quantity,
      })),
    ),
    needsCheck: row.needs_check,
    requestedAt: new Date(row.transfer_steps[0].done_at),
  };
}
