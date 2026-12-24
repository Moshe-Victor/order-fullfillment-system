"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { requireAccess } from "@/app/access";
import { createAdjustStockUseCase } from "@/composition/inventory";
import type { AdjustmentFormState } from "@/modules/inventory/ui/components/adjustment-form";
import {
  ConflictError,
  NotFoundError,
  ValidationError,
} from "@/shared/domain/errors/domain.errors";

const adjustStockSchema = z.object({
  variantId: z.uuid(),
  locationId: z.uuid({ error: "Choose a location." }),
  direction: z.enum(["take-off", "add"], {
    error: "Choose whether to add or take off.",
  }),
  quantity: z
    .string()
    .trim()
    .regex(/^\d{1,6}$/, { error: "Enter a whole number, such as 2." })
    .transform(Number),
  reason: z.string({ error: "Choose a reason." }).max(50),
  note: z.string().max(1000),
});

export async function adjustStock(
  variantId: string,
  _state: AdjustmentFormState,
  form: FormData,
): Promise<AdjustmentFormState> {
  // The form is hidden from everyone else, but a request can be sent without it.
  const user = await requireAccess("stock");
  if (!user.can("adjust-stock")) {
    return { error: "Only a manager can adjust stock." };
  }

  const input = adjustStockSchema.safeParse({
    ...Object.fromEntries(form),
    variantId,
  });
  if (!input.success) return { error: input.error.issues[0].message };

  const { direction, quantity, ...details } = input.data;

  try {
    const useCase = await createAdjustStockUseCase();
    const level = await useCase.execute({
      ...details,
      quantity: direction === "add" ? quantity : -quantity,
    });

    revalidatePath("/stock", "layout");

    return { message: `Saved. There are now ${level.onHand} there.` };
  } catch (error) {
    if (
      error instanceof ValidationError ||
      error instanceof NotFoundError ||
      error instanceof ConflictError
    ) {
      return { error: error.message };
    }
    throw error;
  }
}
