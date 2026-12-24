"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { requireAccess } from "@/app/access";
import { createRequestTransferUseCase } from "@/composition/transfers";
import type { TransferInput } from "@/modules/transfers/application/dtos/transfer-form.dto";
import type { TransferFormState } from "@/modules/transfers/ui/components/transfer-form";
import {
  ConflictError,
  NotFoundError,
  ValidationError,
} from "@/shared/domain/errors/domain.errors";

const text = z.string().max(300);

// Checks the shape of what the form sent. The use case checks the rest.
const transferInputSchema = z.object({
  fromLocationId: text,
  toLocationId: text,
  reason: text,
  items: z.array(z.object({ variantId: text, quantity: z.number() })).max(500),
});

export async function requestTransfer(
  _state: TransferFormState,
  transfer: TransferInput,
): Promise<TransferFormState> {
  const user = await requireAccess("transfers");

  const input = transferInputSchema.safeParse(transfer);
  if (!input.success) return { error: "Check the transfer and try again." };

  const { fromLocationId, toLocationId } = input.data;
  if (
    !user.canTransferAt(fromLocationId) &&
    !user.canTransferAt(toLocationId)
  ) {
    return {
      error:
        "You can only request transfers to or from the location where you work.",
    };
  }

  let transferId: string;
  try {
    const useCase = await createRequestTransferUseCase();
    const requested = await useCase.execute(input.data);
    transferId = requested.id;
  } catch (error) {
    if (error instanceof ConflictError) {
      // Shows the latest numbers beside each item.
      revalidatePath("/transfers/new");
      return { error: error.message };
    }
    if (error instanceof ValidationError || error instanceof NotFoundError) {
      return { error: error.message };
    }
    throw error;
  }

  revalidatePath("/transfers", "layout");
  // The items are now set aside, so there are fewer available for orders too.
  revalidatePath("/stock", "layout");
  revalidatePath("/orders", "layout");
  redirect(`/transfers/${transferId}`);
}
