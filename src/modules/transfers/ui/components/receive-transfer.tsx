"use client";

import { startTransition, useActionState } from "react";

import type { TransferLine } from "@/modules/transfers/application/dtos/transfer-details.dto";
import type { CountedItem } from "@/modules/transfers/domain/transfer-count";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";

export interface ReceiveTransferState {
  error?: string;
}

// Where staff enter what they counted when a transfer arrives. The boxes start empty, so nobody
// accepts a number they haven't counted.
export function ReceiveTransfer({
  lines,
  locationName,
  action,
}: {
  lines: TransferLine[];
  locationName: string;
  action: (
    state: ReceiveTransferState,
    counted: CountedItem[],
  ) => Promise<ReceiveTransferState>;
}) {
  const [state, receive, isPending] = useActionState(action, {});

  return (
    <form
      // Sent this way, the form keeps what was typed when something needs correcting.
      onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const counted = lines.map(({ variantId }) => ({
          variantId,
          quantity: Number(form.get(variantId)),
        }));
        startTransition(() => receive(counted));
      }}
      className="space-y-3 rounded-lg border p-4"
    >
      <h2 className="text-lg font-medium">Next step</h2>
      <p className="text-sm text-muted-foreground">
        When the items reach {locationName}, count them and enter how many
        arrived. That adds them to its stock, and it can&apos;t be undone. If
        any are missing, the manager is told.
      </p>
      <ul className="divide-y border-y">
        {lines.map((line) => {
          const name = `${line.productName}, ${line.colour}, ${line.size}`;

          return (
            <li
              key={line.variantId}
              className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3 text-sm"
            >
              <label htmlFor={line.variantId}>{name}</label>
              <span className="flex items-center gap-2">
                <Input
                  id={line.variantId}
                  name={line.variantId}
                  type="number"
                  aria-label={`How many arrived of ${name}`}
                  min={0}
                  max={line.quantity}
                  required
                  className="w-20"
                />
                of {line.quantity} sent
              </span>
            </li>
          );
        })}
      </ul>
      {state.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
      <Button type="submit" disabled={isPending}>
        {isPending ? "Saving…" : "Mark as received"}
      </Button>
    </form>
  );
}
