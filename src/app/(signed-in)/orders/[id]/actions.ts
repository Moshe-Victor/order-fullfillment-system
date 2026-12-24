"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { requireAccess } from "@/app/access";
import { loadOrder } from "@/app/(signed-in)/orders/load-order";
import {
  createCancelOrderUseCase,
  createConfirmOrderUseCase,
  createMoveOrderOnUseCase,
} from "@/composition/orders";
import type { CancelOrderState } from "@/modules/orders/ui/components/cancel-order";
import type { ConfirmOrderState } from "@/modules/orders/ui/components/confirm-order";
import type { NextStepState } from "@/modules/orders/ui/components/next-step";
import {
  ConflictError,
  NotFoundError,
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

// Runs a change, and turns a refusal into a message for the screen.
async function changeOrder(
  change: () => Promise<void>,
): Promise<{ error?: string }> {
  let result = {};
  try {
    await change();
  } catch (error) {
    if (!(error instanceof ConflictError || error instanceof NotFoundError)) {
      throw error;
    }
    result = { error: error.message };
  }

  // Also after a refusal, so the page shows the latest status, prices and stock.
  revalidatePath("/orders", "layout");
  // A customer's page lists their orders, and the stock pages show what's on hand and reserved.
  revalidatePath("/customers", "layout");
  revalidatePath("/stock", "layout");

  return result;
}
