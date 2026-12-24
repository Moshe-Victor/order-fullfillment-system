"use client";

import { useActionState, useState } from "react";

import { Button } from "@/shared/ui/button";

export interface CancelTransferState {
  error?: string;
}

// Cancels a transfer. It asks first, because a cancelled transfer can't be brought back.
export function CancelTransfer({
  transferNumber,
  fromName,
  orderNumber,
  action,
}: {
  transferNumber: number;
  // The location that has its items set aside.
  fromName: string;
  // The order that's waiting for it, or null.
  orderNumber: number | null;
  action: (state: CancelTransferState) => Promise<CancelTransferState>;
}) {
  const [isAsking, setIsAsking] = useState(false);
  const [state, cancel, isPending] = useActionState(action, {});

  if (!isAsking) {
    return (
      <Button variant="destructive" onClick={() => setIsAsking(true)}>
        Cancel transfer
      </Button>
    );
  }

  return (
    <section className="space-y-3 rounded-lg border border-destructive/50 p-4">
      <h2 className="text-lg font-medium">Cancel transfer {transferNumber}?</h2>
      <p className="text-sm text-muted-foreground">
        Its items stay at {fromName} and can be promised to someone else.{" "}
        {orderNumber !== null &&
          `Order ${orderNumber} needs them, so the manager is told to get them from somewhere else. `}
        You can&apos;t undo this.
      </p>
      {state.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
      <form action={cancel} className="flex flex-wrap gap-2">
        <Button type="submit" variant="destructive" disabled={isPending}>
          {isPending ? "Cancelling…" : "Yes, cancel this transfer"}
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={isPending}
          onClick={() => setIsAsking(false)}
        >
          Keep the transfer
        </Button>
      </form>
    </section>
  );
}
