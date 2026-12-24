"use client";

import { startTransition, useActionState, useRef, useState } from "react";

import { type Direction, reasonsFor } from "@/modules/inventory/domain/reasons";
import { reasonLabels } from "@/modules/inventory/ui/reason-labels";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { NativeSelect, NativeSelectOption } from "@/shared/ui/native-select";

export interface AdjustmentFormState {
  error?: string;
  message?: string;
}

const directions: { value: Direction; label: string }[] = [
  { value: "take-off", label: "Take off" },
  { value: "add", label: "Add" },
];

// Lets a manager add stock or take it off. They always give a reason.
export function AdjustmentForm({
  locations,
  action,
}: {
  locations: { id: string; name: string }[];
  action: (
    state: AdjustmentFormState,
    form: FormData,
  ) => Promise<AdjustmentFormState>;
}) {
  const quantityBox = useRef<HTMLInputElement>(null);
  const noteBox = useRef<HTMLInputElement>(null);
  const [direction, setDirection] = useState<Direction>("take-off");
  const [state, formAction, isPending] = useActionState(
    async (previous: AdjustmentFormState, form: FormData) => {
      const result = await action(previous, form);

      // Empties these after saving, so pressing the button twice can't repeat the change.
      if (result.message) {
        if (quantityBox.current) quantityBox.current.value = "";
        if (noteBox.current) noteBox.current.value = "";
      }

      return result;
    },
    {},
  );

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
      <h2 className="text-lg font-medium">Adjust stock</h2>
      <div className="flex flex-wrap gap-x-6 gap-y-4">
        <div className="space-y-1.5">
          <label htmlFor="location" className="block text-sm font-medium">
            Location
          </label>
          <NativeSelect id="location" name="locationId">
            {locations.map(({ id, name }) => (
              <NativeSelectOption key={id} value={id}>
                {name}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </div>
        <fieldset className="space-y-1.5">
          <legend className="text-sm font-medium">Add or take off?</legend>
          <div className="flex h-8 items-center gap-4">
            {directions.map(({ value, label }) => (
              <label key={value} className="flex items-center gap-2 text-sm">
                <input
                  type="radio"
                  name="direction"
                  value={value}
                  checked={direction === value}
                  onChange={() => setDirection(value)}
                  className="accent-primary"
                />
                {label}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="space-y-1.5">
          <label htmlFor="quantity" className="block text-sm font-medium">
            How many
          </label>
          <Input
            ref={quantityBox}
            id="quantity"
            name="quantity"
            inputMode="numeric"
            autoComplete="off"
            required
            className="w-24"
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="reason" className="block text-sm font-medium">
            Reason
          </label>
          <NativeSelect
            // A new key goes back to "Choose a reason" when the direction changes.
            key={direction}
            id="reason"
            name="reason"
            defaultValue=""
            required
          >
            <NativeSelectOption value="" disabled>
              Choose a reason
            </NativeSelectOption>
            {reasonsFor(direction).map((reason) => (
              <NativeSelectOption key={reason} value={reason}>
                {reasonLabels[reason]}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </div>
      </div>
      <div className="space-y-1.5">
        <label htmlFor="note" className="block text-sm font-medium">
          Note (optional)
        </label>
        <Input
          ref={noteBox}
          id="note"
          name="note"
          autoComplete="off"
          maxLength={200}
        />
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
      <Button type="submit" disabled={isPending}>
        {isPending ? "Saving…" : "Save adjustment"}
      </Button>
    </form>
  );
}
