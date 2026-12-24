"use client";

import { startTransition, useActionState, useState } from "react";

import type { UserAccount } from "@/modules/users/application/dtos/user-account.dto";
import { type Role, roles } from "@/modules/users/domain/roles";
import {
  longestPassword,
  shortestPassword,
} from "@/modules/users/domain/sign-in-details";
import { roleDescriptions, roleLabels } from "@/modules/users/ui/role-labels";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { NativeSelect, NativeSelectOption } from "@/shared/ui/native-select";

export interface UserFormState {
  error?: string;
}

// Adds a user, or changes one when `user` is given. An email and password are only set when adding.
export function UserForm({
  user,
  isYourself = false,
  locations,
  action,
}: {
  user?: UserAccount;
  // Admins can't remove their own admin role, so there's always one left.
  isYourself?: boolean;
  locations: { id: string; name: string }[];
  action: (state: UserFormState, form: FormData) => Promise<UserFormState>;
}) {
  const [state, formAction, isPending] = useActionState(action, {});
  const [chosen, setChosen] = useState<readonly Role[]>(user?.roles ?? []);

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
          defaultValue={user?.name}
          autoComplete="off"
          maxLength={100}
          required
        />
      </div>
      {!user && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="email" className="block text-sm font-medium">
              Email
            </label>
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="off"
              maxLength={254}
              required
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="password" className="block text-sm font-medium">
              Password
            </label>
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete="new-password"
              aria-describedby="password-help"
              minLength={shortestPassword}
              maxLength={longestPassword}
              required
            />
            <p id="password-help" className="text-sm text-muted-foreground">
              At least {shortestPassword} characters. Tell them what it is,
              because the app won&apos;t show it again.
            </p>
          </div>
        </div>
      )}
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Roles</legend>
        <p className="text-sm text-muted-foreground">
          Choose one or more. Someone with several can do what any of them
          allows.
        </p>
        {roles.map((role) => {
          const isLocked = isYourself && role === "admin";

          return (
            <label
              key={role}
              className="flex cursor-pointer items-start gap-3 rounded-lg border px-3 py-2 text-sm has-checked:border-primary has-checked:bg-muted has-disabled:cursor-default"
            >
              <input
                type="checkbox"
                name="roles"
                value={role}
                checked={chosen.includes(role)}
                disabled={isLocked}
                onChange={(event) =>
                  setChosen(
                    event.target.checked
                      ? [...chosen, role]
                      : chosen.filter((other) => other !== role),
                  )
                }
                aria-label={roleLabels[role]}
                aria-describedby={`${role}-help`}
                className="mt-1 accent-primary"
              />
              {/* A box that can't be changed isn't sent, so this sends it. */}
              {isLocked && <input type="hidden" name="roles" value={role} />}
              <span>
                <span className="block font-medium">{roleLabels[role]}</span>
                <span id={`${role}-help`} className="text-muted-foreground">
                  {roleDescriptions[role]}
                  {isLocked && " You can't remove this from yourself."}
                </span>
              </span>
            </label>
          );
        })}
      </fieldset>
      {chosen.includes("fulfilment") && (
        <div className="space-y-1.5">
          <label htmlFor="location" className="block text-sm font-medium">
            Works at
          </label>
          <NativeSelect
            id="location"
            name="locationId"
            defaultValue={user?.locationId ?? ""}
            required
          >
            <NativeSelectOption value="" disabled>
              Choose a location
            </NativeSelectOption>
            {locations.map(({ id, name }) => (
              <NativeSelectOption key={id} value={id}>
                {name}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </div>
      )}
      {state.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
      <Button type="submit" disabled={isPending}>
        {isPending ? "Saving…" : user ? "Save changes" : "Add user"}
      </Button>
    </form>
  );
}
