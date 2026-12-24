"use client";

import { useActionState } from "react";

import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";

export interface PriceFormState {
  // What the box shows, kept so people can correct a mistake instead of starting again.
  price: string;
  error?: string;
  message?: string;
}

// Lets a manager change what a product costs.
export function PriceForm({
  price,
  action,
}: {
  // In pounds, such as "14.00".
  price: string;
  action: (state: PriceFormState, form: FormData) => Promise<PriceFormState>;
}) {
  const [state, formAction, isPending] = useActionState(action, { price });

  return (
    <form action={formAction} className="space-y-1.5">
      <label htmlFor="price" className="text-sm font-medium">
        New price in pounds, including VAT
      </label>
      <div className="flex gap-2">
        <Input
          id="price"
          name="price"
          inputMode="decimal"
          autoComplete="off"
          defaultValue={state.price}
          aria-invalid={Boolean(state.error)}
          aria-describedby="price-result"
          required
          className="w-32"
        />
        <Button type="submit" disabled={isPending}>
          {isPending ? "Saving…" : "Save price"}
        </Button>
      </div>
      <div id="price-result" className="text-sm">
        {state.error && (
          <p role="alert" className="text-destructive">
            {state.error}
          </p>
        )}
        {state.message && <p role="status">{state.message}</p>}
      </div>
    </form>
  );
}
