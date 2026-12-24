"use client";

import { useActionState, useState } from "react";

import { Button } from "@/shared/ui/button";

export interface CancelOrderState {
  error?: string;
}

// Cancels an order. It asks first, because a cancelled order can't be brought back.
export function CancelOrder({
  orderNumber,
  isConfirmed,
  reportedMissing,
  action,
}: {
  orderNumber: number;
  // A draft has no items set aside.
  isConfirmed: boolean;
  // Whether staff have said they can't find some of its items.
  reportedMissing: boolean;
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
        {isConfirmed &&
          "Its items can then be promised to other orders, and any transfer that hasn't been sent is cancelled too. "}
        {reportedMissing &&
          "The items that couldn't be found are taken off the stock. "}
        {isConfirmed &&
          "If the customer has paid, refund them separately, because this app doesn't handle payments. "}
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
