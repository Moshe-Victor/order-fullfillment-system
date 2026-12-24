import type { Metadata } from "next";
import Link from "next/link";

import { requireAccess } from "@/app/access";
import { createListLocationsUseCase } from "@/composition/inventory";
import { createListUsersUseCase } from "@/composition/users";
import { UserList } from "@/modules/users/ui/components/user-list";
import { PageHeading } from "@/shared/layout/page-heading";
import { buttonVariants } from "@/shared/ui/button";

export const metadata: Metadata = { title: "Users" };

export default async function UsersPage() {
  await requireAccess("users");

  const [listUsers, listLocations] = await Promise.all([
    createListUsersUseCase(),
    createListLocationsUseCase(),
  ]);
  const [users, locations] = await Promise.all([
    listUsers.execute(),
    listLocations.execute(),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <PageHeading
          title="Users"
          description="The people who use the app. Select one to change their roles."
        />
        <Link href="/users/new" className={buttonVariants()}>
          Add a user
        </Link>
      </div>
      <UserList
        users={users}
        locationNames={Object.fromEntries(
          locations.map(({ id, name }) => [id, name]),
        )}
      />
    </div>
  );
}
