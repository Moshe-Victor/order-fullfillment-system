import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";

import { requireAccess } from "@/app/access";
import { changeUser } from "@/app/(signed-in)/users/[id]/actions";
import { createListLocationsUseCase } from "@/composition/inventory";
import { createGetUserUseCase } from "@/composition/users";
import { UserForm } from "@/modules/users/ui/components/user-form";
import { NotFoundError } from "@/shared/domain/errors/domain.errors";
import { BackLink } from "@/shared/layout/back-link";
import { PageHeading } from "@/shared/layout/page-heading";

// `cache` means the page and its title share one read of the database.
const loadUser = cache(async (id: string) => {
  await requireAccess("users");

  try {
    const getUser = await createGetUserUseCase();
    return await getUser.execute(id);
  } catch (error) {
    if (error instanceof NotFoundError) notFound();
    throw error;
  }
});

export async function generateMetadata({
  params,
}: PageProps<"/users/[id]">): Promise<Metadata> {
  const user = await loadUser((await params).id);

  return { title: user.name };
}

export default async function UserPage({ params }: PageProps<"/users/[id]">) {
  const admin = await requireAccess("users");
  const user = await loadUser((await params).id);
  const listLocations = await createListLocationsUseCase();
  const locations = await listLocations.execute();

  return (
    <div className="max-w-2xl space-y-6">
      <BackLink href="/users">All users</BackLink>
      <PageHeading title={user.name} description={user.email} />
      <UserForm
        user={user}
        isYourself={user.id === admin.id}
        locations={locations.map(({ id, name }) => ({ id, name }))}
        action={changeUser.bind(null, user.id)}
      />
    </div>
  );
}
