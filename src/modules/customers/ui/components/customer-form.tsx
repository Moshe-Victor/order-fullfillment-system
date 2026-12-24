"use client";

import { startTransition, useActionState } from "react";

import type { CustomerDetails } from "@/modules/customers/application/dtos/customer-details.dto";
import { AddressFields } from "@/shared/forms/address-fields";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";

export interface CustomerFormState {
  error?: string;
}

// Adds a customer, or edits one when `customer` is given.
export function CustomerForm({
  customer,
  action,
}: {
  customer?: Omit<CustomerDetails, "address"> & {
    address: CustomerDetails["address"] | null;
  };
  action: (
    state: CustomerFormState,
    form: FormData,
  ) => Promise<CustomerFormState>;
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
      className="space-y-6 rounded-lg border p-4"
    >
      <div className="space-y-1.5">
        <label htmlFor="name" className="block text-sm font-medium">
          Name
        </label>
        <Input
          id="name"
          name="name"
          defaultValue={customer?.name}
          autoComplete="off"
          maxLength={100}
          required
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="email" className="block text-sm font-medium">
            Email
          </label>
          <Input
            id="email"
            name="email"
            type="email"
            defaultValue={customer?.email}
            autoComplete="off"
            maxLength={254}
            required
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="phone" className="block text-sm font-medium">
            Phone (optional)
          </label>
          <Input
            id="phone"
            name="phone"
            type="tel"
            defaultValue={customer?.phone}
            autoComplete="off"
            maxLength={30}
          />
        </div>
      </div>
      <fieldset className="space-y-3">
        <legend className="font-medium">Address (optional)</legend>
        <p className="text-sm text-muted-foreground">
          New orders for delivery start with this address. Leave it empty for
          someone who only collects.
        </p>
        <AddressFields address={customer?.address ?? null} />
      </fieldset>
      {state.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
      <Button type="submit" disabled={isPending}>
        {isPending ? "Saving…" : customer ? "Save changes" : "Add customer"}
      </Button>
    </form>
  );
}
