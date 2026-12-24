import type { Metadata } from "next";
import Link from "next/link";

import { requireAccess } from "@/app/access";
import { createListOrdersUseCase } from "@/composition/orders";
import { OrderList } from "@/modules/orders/ui/components/order-list";
import { PageHeading } from "@/shared/layout/page-heading";
import { buttonVariants } from "@/shared/ui/button";

export const metadata: Metadata = { title: "Orders" };

export default async function OrdersPage() {
  const user = await requireAccess("orders");

  // Every order is still a draft, and only the people who write orders can see drafts.
  if (!user.can("edit-orders")) {
    return (
      <div className="space-y-6">
        <PageHeading title="Orders" description="Orders to pick and pack." />
        <p className="rounded-lg border border-dashed p-12 text-center text-sm text-muted-foreground">
          Nothing to pick yet. Orders will appear here once sales staff can
          confirm them, which is a later stage.
        </p>
      </div>
    );
  }

  const listOrders = await createListOrdersUseCase();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <PageHeading
          title="Orders"
          description="Newest first. Select an order to see what's in it."
        />
        <Link href="/orders/new" className={buttonVariants()}>
          Create an order
        </Link>
      </div>
      <OrderList orders={await listOrders.execute()} />
    </div>
  );
}
