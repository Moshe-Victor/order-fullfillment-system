"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { requireAccess } from "@/app/access";
import { readUserDetails } from "@/app/(signed-in)/users/user-input";
import { createChangeUserUseCase } from "@/composition/users";
import type { UserFormState } from "@/modules/users/ui/components/user-form";
import {
  NotFoundError,
  ValidationError,
} from "@/shared/domain/errors/domain.errors";

export async function changeUser(
  userId: string,
  _state: UserFormState,
  form: FormData,
): Promise<UserFormState> {
  const admin = await requireAccess("users");

  const id = z.uuid().safeParse(userId);
  const input = readUserDetails(form);
  if (!id.success || !input.success) {
    return { error: "Check the details and try again." };
  }

  try {
    const useCase = await createChangeUserUseCase();
    await useCase.execute(id.data, input.data, admin.id);
  } catch (error) {
    if (error instanceof ValidationError || error instanceof NotFoundError) {
      return { error: error.message };
    }
    throw error;
  }

  // Admins can change themselves, and every page shows their name and menu.
  revalidatePath("/", "layout");
  redirect("/users");
}
