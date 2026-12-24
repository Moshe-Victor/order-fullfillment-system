import "server-only";

import { notFound } from "next/navigation";
import { cache } from "react";

import { requireAccess } from "@/app/access";
import { createGetTransferUseCase } from "@/composition/transfers";
import { NotFoundError } from "@/shared/domain/errors/domain.errors";

// `cache` means the page and its title share one read of the database.
export const loadTransfer = cache(async (id: string) => {
  await requireAccess("transfers");

  try {
    const getTransfer = await createGetTransferUseCase();
    return await getTransfer.execute(id);
  } catch (error) {
    if (error instanceof NotFoundError) notFound();
    throw error;
  }
});
