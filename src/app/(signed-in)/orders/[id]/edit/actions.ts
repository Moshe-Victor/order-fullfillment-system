"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { requireAccess } from "@/app/access";
import { orderInputSchema } from "@/app/(signed-in)/orders/order-input";
import { createEditOrderUseCase } from "@/composition/orders";
import type { OrderInput } from "@/modules/orders/application/dtos/order-form.dto";
import type { OrderFormState } from "@/modules/orders/ui/components/order-form";
import {
  ConflictError,
  NotFoundError,
  ValidationError,
} from "@/shared/domain/errors/domain.errors";

const editOrderSchema = z.object({
  id: z.uuid(),
  version: z.number().int().min(1),
  order: orderInputSchema,
});

// `version` is the one that was opened, so nobody can overwrite changes they haven't seen.
export async function editOrder(
  id: string,
  version: number,
  _state: OrderFormState,
  order: OrderInput,
): Promise<OrderFormState> {
  // The page is closed to everyone else, but a request can be sent without it.
  const user = await requireAccess("orders");
  if (!user.can("edit-orders")) {
    return { error: "Only sales staff and the manager can edit orders." };
  }

  const input = editOrderSchema.safeParse({ id, version, order });
  if (!input.success) return { error: "Check the order and try again." };

  try {
    const useCase = await createEditOrderUseCase();
    await useCase.execute(input.data.id, input.data.version, input.data.order);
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

  revalidatePath("/orders", "layout");
  // A customer's page lists their orders.
  revalidatePath("/customers", "layout");
  redirect(`/orders/${input.data.id}`);
}
