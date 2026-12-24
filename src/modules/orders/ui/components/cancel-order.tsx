"use client";

import { useActionState, useState } from "react";

import { Button } from "@/shared/ui/button";

export interface CancelOrderState {
  error?: string;
}

// Cancels an order. It asks first, because a cancelled order can't be brought back.
export function CancelOrder({
  orderNumber,
  freesStockAt,
  action,
}: {
  orderNumber: number;
  // The location that has its items set aside. Null for a draft, which has none.
  freesStockAt: string | null;
  action: (state: CancelOrderState) => Promise<CancelOrderState>;
}) {
  const [isAsking, setIsAsking] = useState(false);
  const [state, cancel, isPending] = useActionState(action, {});

  if (!isAsking) {
    return (
      <Button variant="destructive" onClick={() => setIsAsking(true)}>
        Cancel order
      </Button>
    );
  }

  return (
    <section className="space-y-3 rounded-lg border border-destructive/50 p-4">
      <h2 className="text-lg font-medium">Cancel order {orderNumber}?</h2>
      <p className="text-sm text-muted-foreground">
        {freesStockAt &&
          `Its items at ${freesStockAt} can then be promised to other orders. If the customer has paid, refund them separately, because this app doesn't handle payments. `}
        You can&apos;t undo this.
      </p>
      {state.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
      <form action={cancel} className="flex flex-wrap gap-2">
        <Button type="submit" variant="destructive" disabled={isPending}>
          {isPending ? "Cancelling…" : "Yes, cancel this order"}
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={isPending}
          onClick={() => setIsAsking(false)}
        >
          Keep the order
        </Button>
      </form>
    </section>
  );
}
