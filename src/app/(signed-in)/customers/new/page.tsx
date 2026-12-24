import type { Metadata } from "next";

import { requireAccess } from "@/app/access";
import { addCustomer } from "@/app/(signed-in)/customers/new/actions";
import { CustomerForm } from "@/modules/customers/ui/components/customer-form";
import { BackLink } from "@/shared/layout/back-link";
import { PageHeading } from "@/shared/layout/page-heading";

export const metadata: Metadata = { title: "Add a customer" };

export default async function NewCustomerPage() {
  await requireAccess("customers");

  return (
    <div className="max-w-2xl space-y-6">
      <BackLink href="/customers">All customers</BackLink>
      <PageHeading
        title="Add a customer"
        description="Use made-up details only."
      />
      <CustomerForm action={addCustomer} />
    </div>
  );
}
