"use server";

import { redirect } from "next/navigation";

import { createSignOutUseCase } from "@/composition/users";

export async function signOut() {
  const useCase = await createSignOutUseCase();
  await useCase.execute();

  redirect("/sign-in");
}
