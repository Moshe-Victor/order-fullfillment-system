import type { Metadata } from "next";
import Link from "next/link";

import { requireAccess } from "@/app/access";
import { createListOrdersUseCase } from "@/composition/orders";
import { MissingItemsNotice } from "@/modules/orders/ui/components/missing-items-notice";
import { OrderList } from "@/modules/orders/ui/components/order-list";
import { PageHeading } from "@/shared/layout/page-heading";
import { buttonVariants } from "@/shared/ui/button";

export const metadata: Metadata = { title: "Orders" };

export default async function OrdersPage() {
  const user = await requireAccess("orders");

  const listOrders = await createListOrdersUseCase();
  const orders = await listOrders.execute();

  // The database only gives warehouse and shop staff orders once they've been confirmed.
  if (!user.can("edit-orders")) {
    return (
      <div className="space-y-6">
        <PageHeading
          title="Orders"
          description="Newest first. Select an order to see what's in it and move it on."
        />
        {orders.length > 0 ? (
          <OrderList orders={orders} />
        ) : (
          <p className="rounded-lg border border-dashed p-12 text-center text-sm text-muted-foreground">
            Nothing to pick yet. Orders appear here once sales staff confirm
            them.
          </p>
        )}
      </div>
    );
  }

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
      {user.can("replace-missing-items") && (
        <MissingItemsNotice orders={orders} />
      )}
      <OrderList orders={orders} />
    </div>
  );
}
