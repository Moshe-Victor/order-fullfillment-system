import type { Metadata } from "next";

import { requireAccess } from "@/app/access";
import { addUser } from "@/app/(signed-in)/users/new/actions";
import { createListLocationsUseCase } from "@/composition/inventory";
import { UserForm } from "@/modules/users/ui/components/user-form";
import { BackLink } from "@/shared/layout/back-link";
import { PageHeading } from "@/shared/layout/page-heading";

export const metadata: Metadata = { title: "Add a user" };

export default async function NewUserPage() {
  await requireAccess("users");

  const listLocations = await createListLocationsUseCase();
  const locations = await listLocations.execute();

  return (
    <div className="max-w-2xl space-y-6">
      <BackLink href="/users">All users</BackLink>
      <PageHeading
        title="Add a user"
        description="They can sign in as soon as you add them. Use made-up details only."
      />
      <UserForm
        locations={locations.map(({ id, name }) => ({ id, name }))}
        action={addUser}
      />
    </div>
  );
}
