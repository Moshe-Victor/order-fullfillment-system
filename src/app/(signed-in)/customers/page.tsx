import type { Metadata } from "next";
import Link from "next/link";

import { requireAccess } from "@/app/access";
import { createListCustomersUseCase } from "@/composition/customers";
import { CustomerList } from "@/modules/customers/ui/components/customer-list";
import { PageHeading } from "@/shared/layout/page-heading";
import { buttonVariants } from "@/shared/ui/button";

export const metadata: Metadata = { title: "Customers" };

export default async function CustomersPage() {
  await requireAccess("customers");

  const listCustomers = await createListCustomersUseCase();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <PageHeading
          title="Customers"
          description="The people who buy from you. Select one to see their orders."
        />
        <Link href="/customers/new" className={buttonVariants()}>
          Add a customer
        </Link>
      </div>
      <CustomerList customers={await listCustomers.execute()} />
    </div>
  );
}
