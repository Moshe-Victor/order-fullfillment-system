"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { requireAccess } from "@/app/access";
import { loadTransfer } from "@/app/(signed-in)/transfers/load-transfer";
import {
  createCancelTransferUseCase,
  createCheckMissingItemsUseCase,
  createReceiveTransferUseCase,
  createSendTransferUseCase,
} from "@/composition/transfers";
import type { CountedItem } from "@/modules/transfers/domain/transfer-count";
import {
  ConflictError,
  NotFoundError,
  ValidationError,
} from "@/shared/domain/errors/domain.errors";

interface ActionState {
  error?: string;
}

const openAgain = "Open the transfer again and try again.";

// The buttons are hidden from everyone who can't use them, but a request can be sent without them.
// That's why each action checks who is asking.
export async function sendTransfer(id: string): Promise<ActionState> {
  const user = await requireAccess("transfers");
  if (!z.uuid().safeParse(id).success) return { error: openAgain };

  const { from } = await loadTransfer(id);
  if (!user.canTransferAt(from.id)) {
    return { error: `Only staff at ${from.name} and the manager can do this.` };
  }

  return changeTransfer(async () => {
    const useCase = await createSendTransferUseCase();
    await useCase.execute(id);
  });
}

const receiveSchema = z.object({
  id: z.uuid(),
  counted: z
    .array(z.object({ variantId: z.uuid(), quantity: z.number() }))
    .max(500),
});

export async function receiveTransfer(
  id: string,
  _state: ActionState,
  counted: CountedItem[],
): Promise<ActionState> {
  const user = await requireAccess("transfers");
  const input = receiveSchema.safeParse({ id, counted });
  if (!input.success) return { error: openAgain };

  const { to } = await loadTransfer(input.data.id);
  if (!user.canTransferAt(to.id)) {
    return { error: `Only staff at ${to.name} and the manager can do this.` };
  }

  return changeTransfer(async () => {
    const useCase = await createReceiveTransferUseCase();
    await useCase.execute(input.data.id, input.data.counted);
  });
}

export async function cancelTransfer(id: string): Promise<ActionState> {
  const user = await requireAccess("transfers");
  if (!z.uuid().safeParse(id).success) return { error: openAgain };

  const { from, to } = await loadTransfer(id);
  if (!user.canTransferAt(from.id) && !user.canTransferAt(to.id)) {
    return {
      error: `Only staff at ${from.name} or ${to.name} and the manager can do this.`,
    };
  }

  return changeTransfer(async () => {
    const useCase = await createCancelTransferUseCase();
    await useCase.execute(id);
  });
}

export async function checkMissingItems(id: string): Promise<ActionState> {
  const user = await requireAccess("transfers");
  if (!user.can("check-missing-items")) {
    return { error: "Only the manager can do this." };
  }
  if (!z.uuid().safeParse(id).success) return { error: openAgain };

  return changeTransfer(async () => {
    const useCase = await createCheckMissingItemsUseCase();
    await useCase.execute(id);
  });
}

// Runs a change, and turns a refusal into a message for the screen.
async function changeTransfer(
  change: () => Promise<void>,
): Promise<ActionState> {
  let result: ActionState = {};
  try {
    await change();
  } catch (error) {
    if (!(
      error instanceof ConflictError ||
      error instanceof NotFoundError ||
      error instanceof ValidationError
    )) {
      throw error;
    }
    result = { error: error.message };
  }

  // Also after a refusal, so the page shows the latest status.
  revalidatePath("/transfers", "layout");
  // The stock pages show what moved, and a draft order shows what's available.
  revalidatePath("/stock", "layout");
  revalidatePath("/orders", "layout");

  return result;
}
