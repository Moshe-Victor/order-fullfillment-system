"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { requireAccess } from "@/app/access";
import { loadOrder } from "@/app/(signed-in)/orders/load-order";
import {
  createCancelOrderUseCase,
  createConfirmOrderUseCase,
  createMarkItemsFoundUseCase,
  createMoveOrderOnUseCase,
  createReplaceMissingItemsUseCase,
  createReportMissingItemsUseCase,
} from "@/composition/orders";
import type { CancelOrderState } from "@/modules/orders/ui/components/cancel-order";
import type { ConfirmOrderState } from "@/modules/orders/ui/components/confirm-order";
import type { ReplaceMissingItemsState } from "@/modules/orders/ui/components/replace-missing-items";
import type { ReportMissingItemsState } from "@/modules/orders/ui/components/report-missing-items";
import type { NextStepState } from "@/shared/forms/next-step";
import {
  ConflictError,
  NotFoundError,
  ValidationError,
} from "@/shared/domain/errors/domain.errors";

const confirmOrderSchema = z.object({
  id: z.uuid(),
  version: z.number().int().min(1),
  totalPence: z.number().int().min(0),
});

// `version` and `totalPence` are what was on the screen, so nobody confirms something they haven't
// seen.
export async function confirmOrder(
  id: string,
  version: number,
  totalPence: number,
): Promise<ConfirmOrderState> {
  // The button is hidden from everyone else, but a request can be sent without it.
  const user = await requireAccess("orders");
  if (!user.can("edit-orders")) {
    return { error: "Only sales staff and the manager can confirm orders." };
  }

  const input = confirmOrderSchema.safeParse({ id, version, totalPence });
  if (!input.success) return { error: "Open the order again and try again." };

  return changeOrder(async () => {
    const useCase = await createConfirmOrderUseCase();
    await useCase.execute(input.data.id, input.data);
  });
}

const orderVersionSchema = z.object({
  id: z.uuid(),
  version: z.number().int().min(1),
});

// Moves an order to its next step. `version` is the one that was on the screen.
export async function moveOrderOn(
  id: string,
  version: number,
): Promise<NextStepState> {
  const user = await requireAccess("orders");
  const input = orderVersionSchema.safeParse({ id, version });
  if (!input.success) return { error: "Open the order again and try again." };

  const { sendingLocation } = await loadOrder(input.data.id);
  if (!user.canFulfilAt(sendingLocation.id)) {
    return {
      error: `Only staff at ${sendingLocation.name} and the manager can do this.`,
    };
  }

  return changeOrder(async () => {
    const useCase = await createMoveOrderOnUseCase();
    await useCase.execute(input.data.id, input.data.version);
  });
}

// `version` is the one that was on the screen.
export async function cancelOrder(
  id: string,
  version: number,
): Promise<CancelOrderState> {
  const user = await requireAccess("orders");
  if (!user.can("cancel-orders")) {
    return { error: "Only the manager can cancel orders." };
  }

  const input = orderVersionSchema.safeParse({ id, version });
  if (!input.success) return { error: "Open the order again and try again." };

  return changeOrder(async () => {
    const useCase = await createCancelOrderUseCase();
    await useCase.execute(input.data.id, input.data.version);
  });
}

const reportSchema = orderVersionSchema.extend({
  missing: z
    .array(z.object({ variantId: z.uuid(), quantity: z.number() }))
    .max(100),
});

// Tells the manager which items staff can't find.
export async function reportMissingItems(
  id: string,
  version: number,
  _state: ReportMissingItemsState,
  missing: { variantId: string; quantity: number }[],
): Promise<ReportMissingItemsState> {
  const user = await requireAccess("orders");
  const input = reportSchema.safeParse({ id, version, missing });
  if (!input.success) return { error: "Open the order again and try again." };

  const { sendingLocation } = await loadOrder(input.data.id);
  if (!user.canFulfilAt(sendingLocation.id)) {
    return {
      error: `Only staff at ${sendingLocation.name} and the manager can do this.`,
    };
  }

  return changeOrder(async () => {
    const useCase = await createReportMissingItemsUseCase();
    await useCase.execute(
      input.data.id,
      input.data.version,
      input.data.missing,
    );
  });
}

// Says that the missing items have turned up.
export async function markItemsFound(
  id: string,
  version: number,
): Promise<NextStepState> {
  const user = await requireAccess("orders");
  const input = orderVersionSchema.safeParse({ id, version });
  if (!input.success) return { error: "Open the order again and try again." };

  const { sendingLocation } = await loadOrder(input.data.id);
  if (!user.canFulfilAt(sendingLocation.id)) {
    return {
      error: `Only staff at ${sendingLocation.name} and the manager can do this.`,
    };
  }

  return changeOrder(async () => {
    const useCase = await createMarkItemsFoundUseCase();
    await useCase.execute(input.data.id, input.data.version);
  });
}

const replaceSchema = orderVersionSchema.extend({
  chosen: z
    .array(z.object({ variantId: z.uuid(), fromLocationId: z.uuid() }))
    .max(100),
});

// Gets missing items from the locations that the manager chose.
export async function replaceMissingItems(
  id: string,
  version: number,
  _state: ReplaceMissingItemsState,
  chosen: { variantId: string; fromLocationId: string }[],
): Promise<ReplaceMissingItemsState> {
  const user = await requireAccess("orders");
  if (!user.can("replace-missing-items")) {
    return { error: "Only the manager can do this." };
  }

  const input = replaceSchema.safeParse({ id, version, chosen });
  if (!input.success) return { error: "Open the order again and try again." };

  return changeOrder(async () => {
    const useCase = await createReplaceMissingItemsUseCase();
    await useCase.execute(input.data.id, input.data.version, input.data.chosen);
  });
}

// Runs a change, and turns a refusal into a message for the screen.
async function changeOrder(
  change: () => Promise<void>,
): Promise<{ error?: string }> {
  let result = {};
  try {
    await change();
  } catch (error) {
    if (!(
      error instanceof ConflictError ||
      error instanceof NotFoundError ||
      error instanceof ValidationError
    )) {
      throw error;
    }
    result = { error: error.message };
  }

  // Also after a refusal, so the page shows the latest status, prices and stock.
  revalidatePath("/orders", "layout");
  // A customer's page lists their orders, and the stock pages show what's on hand and reserved.
  revalidatePath("/customers", "layout");
  revalidatePath("/stock", "layout");
  // Confirming can request transfers, and cancelling can cancel them.
  revalidatePath("/transfers", "layout");

  return result;
}
