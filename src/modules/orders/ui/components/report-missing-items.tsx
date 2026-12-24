"use client";

import { startTransition, useActionState, useState } from "react";

import type { OrderLine } from "@/modules/orders/application/dtos/order-details.dto";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";

export interface ReportMissingItemsState {
  error?: string;
}

// Where staff say which of an order's items they can't find. It starts closed, because it's rare.
export function ReportMissingItems({
  lines,
  locationName,
  action,
}: {
  lines: OrderLine[];
  locationName: string;
  action: (
    state: ReportMissingItemsState,
    missing: { variantId: string; quantity: number }[],
  ) => Promise<ReportMissingItemsState>;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [state, report, isPending] = useActionState(action, {});
  // Only what should be there. The rest hasn't arrived yet.
  const expected = lines.filter(({ reservedQuantity }) => reservedQuantity > 0);

  if (!isOpen) {
    return (
      <Button variant="outline" onClick={() => setIsOpen(true)}>
        Can&apos;t find an item?
      </Button>
    );
  }

  return (
    <form
      // Sent this way, the form keeps what was typed when something needs correcting.
      onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const missing = expected.map(({ variantId }) => ({
          variantId,
          quantity: Number(form.get(variantId)),
        }));
        startTransition(() => report(missing));
      }}
      className="space-y-3 rounded-lg border p-4"
    >
      <h2 className="text-lg font-medium">Report missing items</h2>
      <p className="text-sm text-muted-foreground">
        Enter how many you can&apos;t find at {locationName}. The order then
        stops until the manager gets them from somewhere else, or cancels it.
      </p>
      <ul className="divide-y border-y">
        {expected.map((line) => {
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
                  aria-label={`How many are missing of ${name}`}
                  min={0}
                  max={line.reservedQuantity}
                  defaultValue={0}
                  required
                  className="w-20"
                />
                of {line.reservedQuantity}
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
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={isPending}>
          {isPending ? "Saving…" : "Tell the manager"}
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={isPending}
          onClick={() => setIsOpen(false)}
        >
          Never mind
        </Button>
      </div>
    </form>
  );
}
