import type { Metadata } from "next";

import { requireAccess } from "@/app/access";
import { editCustomer } from "@/app/(signed-in)/customers/[id]/edit/actions";
import { loadCustomer } from "@/app/(signed-in)/customers/load-customer";
import { CustomerForm } from "@/modules/customers/ui/components/customer-form";
import { BackLink } from "@/shared/layout/back-link";
import { PageHeading } from "@/shared/layout/page-heading";

export const metadata: Metadata = { title: "Edit customer" };

export default async function EditCustomerPage({
  params,
}: PageProps<"/customers/[id]/edit">) {
  await requireAccess("customers");
  const { id, name, email, phone, address } = await loadCustomer(
    (await params).id,
  );

  return (
    <div className="max-w-2xl space-y-6">
      <BackLink href={`/customers/${id}`}>{name}</BackLink>
      <PageHeading
        title="Edit customer"
        description="A new address is used for new orders. Orders that already exist keep theirs."
      />
      <CustomerForm
        // Copied, because a page can only send plain data to the browser.
        customer={{ name, email, phone, address: address && { ...address } }}
        action={editCustomer.bind(null, id)}
      />
    </div>
  );
}
