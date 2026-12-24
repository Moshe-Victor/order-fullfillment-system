"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireAccess } from "@/app/access";
import { readCustomer } from "@/app/(signed-in)/customers/customer-input";
import { createAddCustomerUseCase } from "@/composition/customers";
import type { CustomerFormState } from "@/modules/customers/ui/components/customer-form";
import {
  ConflictError,
  ValidationError,
} from "@/shared/domain/errors/domain.errors";

export async function addCustomer(
  _state: CustomerFormState,
  form: FormData,
): Promise<CustomerFormState> {
  await requireAccess("customers");

  const input = readCustomer(form);
  if (!input.success) return { error: "Check the details and try again." };

  let customerId: string;
  try {
    const useCase = await createAddCustomerUseCase();
    const customer = await useCase.execute(input.data);
    customerId = customer.id;
  } catch (error) {
    if (error instanceof ValidationError || error instanceof ConflictError) {
      return { error: error.message };
    }
    throw error;
  }

  revalidatePath("/customers", "layout");
  redirect(`/customers/${customerId}`);
}
