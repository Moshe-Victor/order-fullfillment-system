import type { Metadata } from "next";
import Link from "next/link";

import { requireAccess } from "@/app/access";
import { confirmOrder } from "@/app/(signed-in)/orders/[id]/actions";
import { loadOrder } from "@/app/(signed-in)/orders/load-order";
import {
  describeShortage,
  findShortages,
} from "@/modules/orders/domain/order-confirmation";
import { ConfirmOrder } from "@/modules/orders/ui/components/confirm-order";
import { OrderLines } from "@/modules/orders/ui/components/order-lines";
import { OrderTotalsList } from "@/modules/orders/ui/components/order-totals";
import { methodLabels, statusLabels } from "@/modules/orders/ui/labels";
import { formatAddress } from "@/shared/domain/address";
import { BackLink } from "@/shared/layout/back-link";
import { PageHeading } from "@/shared/layout/page-heading";
import { formatDateAndTime } from "@/shared/lib/dates";
import { cn } from "@/shared/lib/utils";
import { buttonVariants } from "@/shared/ui/button";

export async function generateMetadata({
  params,
}: PageProps<"/orders/[id]">): Promise<Metadata> {
  const order = await loadOrder((await params).id);

  return { title: `Order ${order.number}` };
}

export default async function OrderPage({ params }: PageProps<"/orders/[id]">) {
  const user = await requireAccess("orders");
  const order = await loadOrder((await params).id);
  const { available } = order;
  // Only a draft can still be changed or confirmed.
  const canChange = order.status === "draft" && user.can("edit-orders");

  return (
    <div className="max-w-3xl space-y-6">
      <BackLink href="/orders">All orders</BackLink>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <PageHeading
          title={`Order ${order.number}`}
          description={`Created by ${order.createdBy} on ${formatDateAndTime(order.createdAt)}`}
        />
        {canChange && (
          <Link
            href={`/orders/${order.id}/edit`}
            className={cn(buttonVariants({ variant: "outline" }))}
          >
            Edit order
          </Link>
        )}
      </div>
      <dl className="grid gap-4 rounded-lg border p-4 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-muted-foreground">Status</dt>
          <dd className="font-medium">{statusLabels[order.status]}</dd>
          {order.confirmed && (
            <dd className="text-muted-foreground">
              By {order.confirmed.by} on {formatDateAndTime(order.confirmed.at)}
            </dd>
          )}
        </div>
        <div>
          <dt className="text-muted-foreground">Customer</dt>
          <dd>
            {user.canOpen("customers") ? (
              <Link
                href={`/customers/${order.customer.id}`}
                className="underline decoration-muted-foreground/50 underline-offset-4 hover:decoration-current"
              >
                {order.customer.name}
              </Link>
            ) : (
              order.customer.name
            )}
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">
            {methodLabels[order.method]}
          </dt>
          <dd className="wrap-anywhere">
            {order.address
              ? formatAddress(order.address)
              : order.sendingLocation.name}
          </dd>
        </div>
        {order.method === "delivery" && (
          <div>
            <dt className="text-muted-foreground">Send from</dt>
            <dd>{order.sendingLocation.name}</dd>
          </div>
        )}
      </dl>
      <section className="space-y-3">
        <div>
          <h2 className="text-lg font-medium">Items</h2>
          <p className="text-sm text-muted-foreground">
            {order.status === "draft"
              ? `A draft always uses today's prices. "Available" is how many ${order.sendingLocation.name} can still promise.`
              : `These prices are fixed, and the items are set aside at ${order.sendingLocation.name}.`}
          </p>
        </div>
        <OrderLines lines={order.lines} available={available} />
        <OrderTotalsList totals={order.totals} />
      </section>
      {canChange && (
        <ConfirmOrder
          totalPence={order.totals.totalPence}
          locationName={order.sendingLocation.name}
          shortages={findShortages(
            order.lines.map((line) => ({
              ...line,
              available: available?.[line.variantId] ?? 0,
            })),
          ).map(describeShortage)}
          action={confirmOrder.bind(
            null,
            order.id,
            order.version,
            order.totals.totalPence,
          )}
        />
      )}
    </div>
  );
}
