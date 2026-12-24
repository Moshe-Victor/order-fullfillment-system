"use client";

import { useActionState } from "react";

import { Button } from "@/shared/ui/button";

export interface NextStepState {
  error?: string;
}

// Moves a confirmed order one step further, such as from Picking to Packed.
export function NextStep({
  button,
  explanation,
  action,
}: {
  button: string;
  explanation: string;
  action: (state: NextStepState) => Promise<NextStepState>;
}) {
  const [state, moveOn, isPending] = useActionState(action, {});

  return (
    <section className="space-y-3 rounded-lg border p-4">
      <h2 className="text-lg font-medium">Next step</h2>
      <p className="text-sm text-muted-foreground">{explanation}</p>
      {state.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
      <form action={moveOn}>
        <Button type="submit" disabled={isPending}>
          {isPending ? "Saving…" : button}
        </Button>
      </form>
    </section>
  );
}
