import type { Metadata } from "next";

import { requireAccess } from "@/app/access";
import { EmptyPage } from "@/shared/layout/empty-page";

export const metadata: Metadata = { title: "Customers" };

export default async function CustomersPage() {
  await requireAccess("customers");

  return (
    <EmptyPage title="Customers" description="The people who buy from you." />
  );
}
