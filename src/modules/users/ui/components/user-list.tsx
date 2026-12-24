import Link from "next/link";

import type { UserAccount } from "@/modules/users/application/dtos/user-account.dto";
import { roleLabels } from "@/modules/users/ui/role-labels";

// Everyone who can use the app. Each name opens the page for changing that person.
export function UserList({
  users,
  locationNames,
}: {
  users: UserAccount[];
  // By the location's id.
  locationNames: Record<string, string>;
}) {
  return (
    <div className="overflow-x-auto rounded-lg border">
      <table aria-label="Users" className="w-full text-left text-sm">
        <thead className="bg-muted">
          <tr>
            <th className="px-4 py-2 font-medium">Name</th>
            <th className="px-4 py-2 font-medium">Email</th>
            <th className="px-4 py-2 font-medium">Roles</th>
            <th className="px-4 py-2 font-medium">Works at</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {users.map(({ id, name, email, roles, locationId }) => (
            <tr key={id}>
              <td className="px-4 py-2 font-medium">
                <Link
                  href={`/users/${id}`}
                  className="underline decoration-muted-foreground/50 underline-offset-4 hover:decoration-current"
                >
                  {name}
                </Link>
              </td>
              <td className="px-4 py-2">{email}</td>
              <td className="px-4 py-2">
                {roles.map((role) => roleLabels[role]).join(", ")}
              </td>
              <td className="px-4 py-2 whitespace-nowrap">
                {locationId ? (
                  locationNames[locationId]
                ) : (
                  <span className="text-muted-foreground">No set location</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
