"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { requireAccess } from "@/app/access";
import { createConfirmOrderUseCase } from "@/composition/orders";
import type { ConfirmOrderState } from "@/modules/orders/ui/components/confirm-order";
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

  let result: ConfirmOrderState = {};
  try {
    const useCase = await createConfirmOrderUseCase();
    await useCase.execute(input.data.id, input.data);
  } catch (error) {
    if (!(error instanceof ConflictError || error instanceof NotFoundError)) {
      throw error;
    }
    result = { error: error.message };
  }

  // Also after a refusal, so the page shows the latest prices and stock.
  revalidatePath("/orders", "layout");
  // A customer's page lists their orders, and the stock pages show what's reserved.
  revalidatePath("/customers", "layout");
  revalidatePath("/stock", "layout");

  return result;
}
