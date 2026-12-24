"use client";

import { startTransition, useActionState } from "react";

import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { NativeSelect, NativeSelectOption } from "@/shared/ui/native-select";

export interface LowStockLevelFormState {
  error?: string;
  message?: string;
}

// Lets a manager change when an item counts as running low in one location.
export function LowStockLevelForm({
  locations,
  action,
}: {
  locations: { id: string; name: string }[];
  action: (
    state: LowStockLevelFormState,
    form: FormData,
  ) => Promise<LowStockLevelFormState>;
}) {
  const [state, formAction, isPending] = useActionState(action, {});

  return (
    <form
      // Sent this way, the form keeps what was typed when something needs correcting.
      onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        startTransition(() => formAction(form));
      }}
      className="space-y-4 rounded-lg border p-4"
    >
      <div>
        <h2 className="text-lg font-medium">Change the low-stock level</h2>
        <p className="text-sm text-muted-foreground">
          The item joins the low-stock list when its available number falls to
          this.
        </p>
      </div>
      <div className="flex flex-wrap gap-x-6 gap-y-4">
        <div className="space-y-1.5">
          <label htmlFor="level-location" className="block text-sm font-medium">
            Where
          </label>
          <NativeSelect id="level-location" name="locationId">
            {locations.map(({ id, name }) => (
              <NativeSelectOption key={id} value={id}>
                {name}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="level" className="block text-sm font-medium">
            New level
          </label>
          <Input
            id="level"
            name="level"
            inputMode="numeric"
            autoComplete="off"
            required
            className="w-24"
          />
        </div>
      </div>
      {state.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
      {state.message && (
        <p role="status" className="text-sm">
          {state.message}
        </p>
      )}
      <Button type="submit" variant="outline" disabled={isPending}>
        {isPending ? "Saving…" : "Save level"}
      </Button>
    </form>
  );
}
