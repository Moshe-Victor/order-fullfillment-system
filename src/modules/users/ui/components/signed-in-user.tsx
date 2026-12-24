import { LogOut } from "lucide-react";

import type { Role } from "@/modules/users/domain/roles";
import { roleLabels } from "@/modules/users/ui/role-labels";
import { Button } from "@/shared/ui/button";

// Shows who is signed in, with a button to sign out.
export function SignedInUser({
  name,
  roles,
  signOutAction,
}: {
  name: string;
  roles: readonly Role[];
  signOutAction: () => Promise<void>;
}) {
  return (
    <>
      <div className="min-w-0 text-right text-sm leading-tight">
        <p className="truncate font-medium">{name}</p>
        <p className="truncate text-xs text-muted-foreground">
          {roles.map((role) => roleLabels[role]).join(", ")}
        </p>
      </div>
      <form action={signOutAction}>
        <Button type="submit" variant="outline">
          <LogOut aria-hidden="true" />
          Sign out
        </Button>
      </form>
    </>
  );
}
