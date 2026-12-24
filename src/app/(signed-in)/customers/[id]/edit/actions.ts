"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { requireAccess } from "@/app/access";
import { readCustomer } from "@/app/(signed-in)/customers/customer-input";
import { createEditCustomerUseCase } from "@/composition/customers";
import type { CustomerFormState } from "@/modules/customers/ui/components/customer-form";
import {
  ConflictError,
  NotFoundError,
  ValidationError,
} from "@/shared/domain/errors/domain.errors";

export async function editCustomer(
  customerId: string,
  _state: CustomerFormState,
  form: FormData,
): Promise<CustomerFormState> {
  await requireAccess("customers");

  const id = z.uuid().safeParse(customerId);
  const input = readCustomer(form);
  if (!id.success || !input.success) {
    return { error: "Check the details and try again." };
  }

  try {
    const useCase = await createEditCustomerUseCase();
    await useCase.execute(id.data, input.data);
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

  revalidatePath("/customers", "layout");
  // Orders show the customer's name.
  revalidatePath("/orders", "layout");
  redirect(`/customers/${id.data}`);
}
