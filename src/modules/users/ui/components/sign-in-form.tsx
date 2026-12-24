"use client";

import { useActionState } from "react";

import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";

export interface SignInState {
  // Kept so people don't have to type their email again after a mistake.
  email: string;
  error?: string;
}

export function SignInForm({
  action,
}: {
  action: (state: SignInState, form: FormData) => Promise<SignInState>;
}) {
  const [state, formAction, isPending] = useActionState(action, { email: "" });

  return (
    <form action={formAction} className="space-y-4">
      <div className="space-y-1.5">
        <label htmlFor="email" className="text-sm font-medium">
          Email
        </label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          defaultValue={state.email}
          required
        />
      </div>
      <div className="space-y-1.5">
        <label htmlFor="password" className="text-sm font-medium">
          Password
        </label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
        />
      </div>
      {state.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
      <Button type="submit" size="lg" className="w-full" disabled={isPending}>
        {isPending ? "Signing in…" : "Sign in"}
      </Button>
    </form>
  );
}
