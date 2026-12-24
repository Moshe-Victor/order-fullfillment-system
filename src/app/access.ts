import "server-only";

import { redirect } from "next/navigation";
import { cache } from "react";

import { getSetupProblems } from "@/composition/setup-status";
import { createGetCurrentUserUseCase } from "@/composition/users";
import type { Area } from "@/modules/users/domain/roles";

// `cache` means the layout and the page share one answer while a page is being drawn.
export const getCurrentUser = cache(async () => {
  // Without a database nobody can be signed in.
  if (getSetupProblems().length > 0) return null;

  const getUser = await createGetCurrentUserUseCase();

  return getUser.execute();
});

export async function requireUser() {
  return (await getCurrentUser()) ?? redirect("/sign-in");
}

// Every page calls this first. Hiding a menu item isn't enough, because people can type an address.
export async function requireAccess(area: Area) {
  const user = await requireUser();

  if (!user.canOpen(area)) redirect("/no-access");

  return user;
}
