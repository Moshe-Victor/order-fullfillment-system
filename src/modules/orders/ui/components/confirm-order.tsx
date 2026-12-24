"use client";

import { useActionState } from "react";

import { formatPence } from "@/shared/domain/money";
import { Button } from "@/shared/ui/button";

export interface ConfirmOrderState {
  error?: string;
}

// The last step for a draft: confirms it, or says which items there aren't enough of.
export function ConfirmOrder({
  totalPence,
  locationName,
  shortages,
  action,
}: {
  totalPence: number;
  locationName: string;
  // One description for each item there isn't enough of.
  shortages: string[];
  action: (state: ConfirmOrderState) => Promise<ConfirmOrderState>;
}) {
  const [state, confirm, isPending] = useActionState(action, {});

  return (
    <section className="space-y-3 rounded-lg border p-4">
      <h2 className="text-lg font-medium">Confirm this order</h2>
      {shortages.length > 0 ? (
        <div className="space-y-2 text-sm">
          <p>
            {locationName} doesn&apos;t have enough stock, so this order has to
            stay a draft for now:
          </p>
          <ul
            aria-label="Not enough stock"
            className="list-disc space-y-1 pl-5"
          >
            {shortages.map((shortage) => (
              <li key={shortage}>{shortage}</li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">
          Only confirm once the customer has paid {formatPence(totalPence)}.
          This sets the items aside at {locationName} and fixes the prices. You
          can&apos;t edit the order afterwards.
        </p>
      )}
      {state.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
      {shortages.length === 0 && (
        <form action={confirm}>
          <Button type="submit" disabled={isPending}>
            {isPending ? "Confirming…" : "Confirm order"}
          </Button>
        </form>
      )}
    </section>
  );
}
