import type { Metadata } from "next";

import { requireAccess } from "@/app/access";
import { EmptyPage } from "@/shared/layout/empty-page";

export const metadata: Metadata = { title: "Users" };

export default async function UsersPage() {
  await requireAccess("users");

  return (
    <EmptyPage
      title="Users"
      description="The people who use the app and their roles."
    />
  );
}
