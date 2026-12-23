"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import { createSignInUseCase } from "@/composition/users";
import type { SignInState } from "@/modules/users/ui/components/sign-in-form";
import { AuthenticationError } from "@/shared/domain/errors/domain.errors";

const signInSchema = z.object({
  email: z.string().trim().min(1),
  password: z.string().min(1),
});

export async function signIn(
  _state: SignInState,
  form: FormData,
): Promise<SignInState> {
  const input = signInSchema.safeParse(Object.fromEntries(form));

  if (!input.success) {
    return { email: "", error: "Enter your email and password." };
  }

  try {
    const useCase = await createSignInUseCase();
    await useCase.execute(input.data);
  } catch (error) {
    if (error instanceof AuthenticationError) {
      return { email: input.data.email, error: error.message };
    }
    throw error;
  }

  redirect("/");
}
