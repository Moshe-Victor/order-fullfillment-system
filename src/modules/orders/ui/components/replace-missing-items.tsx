"use client";

import { startTransition, useActionState } from "react";

import { Button } from "@/shared/ui/button";
import { NativeSelect } from "@/shared/ui/native-select";

export interface ReplaceMissingItemsState {
  error?: string;
}

// One item the order still needs, and the locations that have some.
export interface ItemToReplace {
  variantId: string;
  name: string;
  quantity: number;
  sources: { id: string; name: string; available: number }[];
}

// Where the manager picks which location sends an order's missing items.
export function ReplaceMissingItems({
  items,
  explanation,
  action,
}: {
  items: ItemToReplace[];
  explanation: string;
  action: (
    state: ReplaceMissingItemsState,
    chosen: { variantId: string; fromLocationId: string }[],
  ) => Promise<ReplaceMissingItemsState>;
}) {
  const [state, replace, isPending] = useActionState(action, {});
  const canReplace = items.some(({ sources }) => sources.length > 0);

  return (
    <form
      // Sent this way, the form keeps what was chosen when something needs correcting.
      onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const chosen = items
          .map(({ variantId }) => ({
            variantId,
            fromLocationId: String(form.get(variantId) ?? ""),
          }))
          .filter(({ fromLocationId }) => fromLocationId);
        startTransition(() => replace(chosen));
      }}
      className="space-y-3 rounded-lg border border-destructive/50 p-4"
    >
      <h2 className="text-lg font-medium">Some items are missing</h2>
      <p className="text-sm text-muted-foreground">{explanation}</p>
      <ul className="divide-y border-y">
        {items.map(({ variantId, name, quantity, sources }) => (
          <li
            key={variantId}
            className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3 text-sm"
          >
            <label htmlFor={variantId}>
              {quantity} × {name}
            </label>
            {sources.length > 0 ? (
              <NativeSelect
                id={variantId}
                name={variantId}
                aria-label={`Where to get ${name}`}
                defaultValue=""
              >
                <option value="">Choose a location</option>
                {sources.map(({ id, name: location, available }) => (
                  <option key={id} value={id}>
                    {location} ({available} available)
                  </option>
                ))}
              </NativeSelect>
            ) : (
              <span className="text-muted-foreground">
                No other location has any
              </span>
            )}
          </li>
        ))}
      </ul>
      {state.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
      {canReplace && (
        <Button type="submit" disabled={isPending}>
          {isPending ? "Saving…" : "Get the missing items"}
        </Button>
      )}
    </form>
  );
}
