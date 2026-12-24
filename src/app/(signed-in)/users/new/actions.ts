"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireAccess } from "@/app/access";
import { readNewUser } from "@/app/(signed-in)/users/user-input";
import { createAddUserUseCase } from "@/composition/users";
import type { UserFormState } from "@/modules/users/ui/components/user-form";
import {
  ConflictError,
  ValidationError,
} from "@/shared/domain/errors/domain.errors";

export async function addUser(
  _state: UserFormState,
  form: FormData,
): Promise<UserFormState> {
  await requireAccess("users");

  const input = readNewUser(form);
  if (!input.success) return { error: "Check the details and try again." };

  try {
    const useCase = await createAddUserUseCase();
    await useCase.execute(input.data);
  } catch (error) {
    if (error instanceof ValidationError || error instanceof ConflictError) {
      return { error: error.message };
    }
    throw error;
  }

  revalidatePath("/users", "layout");
  redirect("/users");
}
