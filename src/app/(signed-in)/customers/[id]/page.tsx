import type { Metadata } from "next";
import Link from "next/link";

import { requireAccess } from "@/app/access";
import { loadCustomer } from "@/app/(signed-in)/customers/load-customer";
import { createListOrdersUseCase } from "@/composition/orders";
import { OrderHistory } from "@/modules/orders/ui/components/order-history";
import { formatAddress } from "@/shared/domain/address";
import { BackLink } from "@/shared/layout/back-link";
import { PageHeading } from "@/shared/layout/page-heading";
import { cn } from "@/shared/lib/utils";
import { buttonVariants } from "@/shared/ui/button";

export async function generateMetadata({
  params,
}: PageProps<"/customers/[id]">): Promise<Metadata> {
  const customer = await loadCustomer((await params).id);

  return { title: customer.name };
}

export default async function CustomerPage({
  params,
}: PageProps<"/customers/[id]">) {
  const user = await requireAccess("customers");
  const customer = await loadCustomer((await params).id);
  const listOrders = await createListOrdersUseCase();
  const orders = await listOrders.execute(customer.id);

  return (
    <div className="max-w-3xl space-y-6">
      <BackLink href="/customers">All customers</BackLink>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <PageHeading title={customer.name} description={customer.email} />
        <Link
          href={`/customers/${customer.id}/edit`}
          className={cn(buttonVariants({ variant: "outline" }))}
        >
          Edit customer
        </Link>
      </div>
      <dl className="grid gap-4 rounded-lg border p-4 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-muted-foreground">Phone</dt>
          <dd>{customer.phone || "Not given"}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Address</dt>
          <dd className="wrap-anywhere">
            {customer.address ? formatAddress(customer.address) : "Not given"}
          </dd>
        </div>
      </dl>
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-lg font-medium">Orders</h2>
          {user.can("edit-orders") && (
            <Link
              href={`/orders/new?customer=${customer.id}`}
              className={buttonVariants()}
            >
              Create an order
            </Link>
          )}
        </div>
        <OrderHistory orders={orders} />
      </section>
    </div>
  );
}
