"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireAccess } from "@/app/access";
import { orderInputSchema } from "@/app/(signed-in)/orders/order-input";
import { createCreateOrderUseCase } from "@/composition/orders";
import type { OrderInput } from "@/modules/orders/application/dtos/order-form.dto";
import type { OrderFormState } from "@/modules/orders/ui/components/order-form";
import {
  NotFoundError,
  ValidationError,
} from "@/shared/domain/errors/domain.errors";

export async function createOrder(
  _state: OrderFormState,
  order: OrderInput,
): Promise<OrderFormState> {
  // The page is closed to everyone else, but a request can be sent without it.
  const user = await requireAccess("orders");
  if (!user.can("edit-orders")) {
    return { error: "Only sales staff and the manager can create orders." };
  }

  const input = orderInputSchema.safeParse(order);
  if (!input.success) return { error: "Check the order and try again." };

  let orderId: string;
  try {
    const useCase = await createCreateOrderUseCase();
    const created = await useCase.execute(input.data);
    orderId = created.id;
  } catch (error) {
    if (error instanceof ValidationError || error instanceof NotFoundError) {
      return { error: error.message };
    }
    throw error;
  }

  revalidatePath("/orders", "layout");
  // A customer's page lists their orders.
  revalidatePath("/customers", "layout");
  redirect(`/orders/${orderId}`);
}
