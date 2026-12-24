import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

import { requireAccess } from "@/app/access";
import {
  cancelOrder,
  confirmOrder,
  markItemsFound,
  moveOrderOn,
  replaceMissingItems,
  reportMissingItems,
} from "@/app/(signed-in)/orders/[id]/actions";
import { loadOrder } from "@/app/(signed-in)/orders/load-order";
import {
  describeShortage,
  findShortages,
} from "@/modules/orders/domain/order-confirmation";
import {
  canCancel,
  findNextStep,
  isSetAside,
} from "@/modules/orders/domain/order-progress";
import {
  canReportMissing,
  countAvailable,
  countUnsupplied,
  findReplacementSources,
  hasReportedMissing,
  planSupply,
} from "@/modules/orders/domain/order-supply";
import { CancelOrder } from "@/modules/orders/ui/components/cancel-order";
import { ConfirmOrder } from "@/modules/orders/ui/components/confirm-order";
import { NextStep } from "@/shared/forms/next-step";
import { OrderLines } from "@/modules/orders/ui/components/order-lines";
import { OrderTimeline } from "@/modules/orders/ui/components/order-timeline";
import { OrderTransfers } from "@/modules/orders/ui/components/order-transfers";
import { ReplaceMissingItems } from "@/modules/orders/ui/components/replace-missing-items";
import { ReportMissingItems } from "@/modules/orders/ui/components/report-missing-items";
import { OrderTotalsList } from "@/modules/orders/ui/components/order-totals";
import {
  describeStep,
  methodLabels,
  statusLabel,
} from "@/modules/orders/ui/labels";
import type { OrderDetails } from "@/modules/orders/application/dtos/order-details.dto";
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

function describeItems(order: OrderDetails) {
  const { status, sendingLocation, history, supplyState } = order;

  if (status === "draft") {
    return `A draft always uses today's prices. "Available" is how many ${sendingLocation.name} can still promise.`;
  }
  if (supplyState !== "ready") {
    return `These prices are fixed. "Ready" is how many are set aside at ${sendingLocation.name} so far.`;
  }
  if (isSetAside(status)) {
    return `These prices are fixed, and the items are set aside at ${sendingLocation.name}.`;
  }
  if (status !== "cancelled") {
    return `These prices are fixed, and the items have left ${sendingLocation.name}.`;
  }
  return history.some((change) => change.step === "confirmed")
    ? "These prices are fixed. The order was cancelled, so nothing is set aside for it."
    : "The order was cancelled before its prices were fixed, so these are today's.";
}

// How many of each item are at the sending location: free to promise to a draft, or ready for an
// order that's still waiting. Everything is there once it's ready, so then there's nothing to show.
function findItemsHere({ status, lines, stock, ...order }: OrderDetails) {
  if (status === "draft") {
    return {
      heading: "Available",
      quantities:
        stock?.find(({ id }) => id === order.sendingLocation.id)?.available ??
        {},
    };
  }
  if (order.supplyState === "ready") return null;

  return {
    heading: "Ready",
    quantities: Object.fromEntries(
      lines.map(({ variantId, reservedQuantity, missingQuantity }) => [
        variantId,
        reservedQuantity - missingQuantity,
      ]),
    ),
  };
}

function nameOf(line: { productName: string; colour: string; size: string }) {
  return `${line.productName}, ${line.colour}, ${line.size}`;
}

// What confirming a draft would bring over from other locations.
function describeTransfers({ lines, sendingLocation, stock }: OrderDetails) {
  return planSupply(lines, sendingLocation.id, stock ?? [])
    .filter(({ fromLocationId }) => fromLocationId !== sendingLocation.id)
    .map(({ variantId, fromLocationId, quantity }) => {
      const line = lines.find((item) => item.variantId === variantId)!;
      const from = stock!.find(({ id }) => id === fromLocationId)!;

      return `${quantity} × ${nameOf(line)}, from ${from.name}`;
    });
}

// What the manager can choose from when items are missing.
function findItemsToReplace({ lines, sendingLocation, stock }: OrderDetails) {
  return lines
    .filter((line) => countUnsupplied(line) > 0)
    .map((line) => ({
      variantId: line.variantId,
      name: nameOf(line),
      quantity: countUnsupplied(line),
      sources: findReplacementSources(
        line,
        sendingLocation.id,
        stock ?? [],
      ).map(({ id, name, available }) => ({
        id,
        name,
        available: available[line.variantId],
      })),
    }));
}

export default async function OrderPage({ params }: PageProps<"/orders/[id]">) {
  const user = await requireAccess("orders");
  const order = await loadOrder((await params).id);
  const { supplyState, sendingLocation } = order;
  // Only a draft can still be changed or confirmed.
  const canChange = order.status === "draft" && user.can("edit-orders");

  const step = findNextStep(order.status, order.method);
  const canFulfil = user.canFulfilAt(sendingLocation.id);
  const reportedMissing = hasReportedMissing(order.lines);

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
          <dd className="font-medium">
            {statusLabel(order.status, order.method, supplyState)}
          </dd>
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
              : sendingLocation.name}
          </dd>
        </div>
        {order.method === "delivery" && (
          <div>
            <dt className="text-muted-foreground">Send from</dt>
            <dd>{sendingLocation.name}</dd>
          </div>
        )}
      </dl>
      <section className="space-y-3">
        <div>
          <h2 className="text-lg font-medium">Items</h2>
          <p className="text-sm text-muted-foreground">
            {describeItems(order)}
          </p>
        </div>
        <OrderLines lines={order.lines} here={findItemsHere(order)} />
        <OrderTotalsList totals={order.totals} />
      </section>
      {order.transfers.length > 0 && (
        <section className="space-y-3">
          <div>
            <h2 className="text-lg font-medium">From other locations</h2>
            <p className="text-sm text-muted-foreground">
              These transfers bring the order&apos;s items to{" "}
              {sendingLocation.name}.
            </p>
          </div>
          <OrderTransfers
            transfers={order.transfers}
            canOpen={user.canOpen("transfers")}
          />
        </section>
      )}
      {canChange && (
        <ConfirmOrder
          totalPence={order.totals.totalPence}
          locationName={sendingLocation.name}
          shortages={findShortages(
            order.lines.map((line) => ({
              ...line,
              available: countAvailable(line.variantId, order.stock ?? []),
            })),
          ).map(describeShortage)}
          transfers={describeTransfers(order)}
          action={confirmOrder.bind(
            null,
            order.id,
            order.version,
            order.totals.totalPence,
          )}
        />
      )}
      {supplyState === "waiting" && (
        <Note>
          Waiting for stock. Every order goes out complete, so{" "}
          {order.status === "confirmed" ? "picking" : "packing"} can start once
          everything has reached {sendingLocation.name}.
        </Note>
      )}
      {supplyState === "items-missing" &&
        (user.can("replace-missing-items") ? (
          <ReplaceMissingItems
            // Starts afresh when what's needed changes.
            key={order.version}
            items={findItemsToReplace(order)}
            explanation={
              reportedMissing
                ? `Staff can't find these at ${sendingLocation.name}. Choose where to get others from, or cancel the order below. Either way, the ones that can't be found are taken off the stock.`
                : `Fewer of these arrived than the order needs, or their transfer was cancelled. Choose where to get them from, or cancel the order below.`
            }
            action={replaceMissingItems.bind(null, order.id, order.version)}
          />
        ) : (
          <Note>
            Some items are missing. The manager has been told, and will get them
            from somewhere else or cancel the order.
          </Note>
        ))}
      {reportedMissing && canFulfil && (
        <NextStep
          title="Have they turned up?"
          button="We've found them"
          explanation="If the missing items turn up, the order can carry on as before."
          action={markItemsFound.bind(null, order.id, order.version)}
        />
      )}
      {step &&
        supplyState === "ready" &&
        (canFulfil ? (
          <NextStep
            {...describeStep(step, order.method, sendingLocation.name)}
            action={moveOrderOn.bind(null, order.id, order.version)}
          />
        ) : (
          user.can("fulfil-orders") && (
            <Note>Staff at {sendingLocation.name} look after this order.</Note>
          )
        ))}
      {canFulfil && canReportMissing(order.status, order.lines) && (
        <ReportMissingItems
          key={order.version}
          lines={order.lines}
          locationName={sendingLocation.name}
          action={reportMissingItems.bind(null, order.id, order.version)}
        />
      )}
      <section className="space-y-3">
        <h2 className="text-lg font-medium">Order history</h2>
        <OrderTimeline
          method={order.method}
          createdBy={order.createdBy}
          createdAt={order.createdAt}
          history={order.history}
        />
      </section>
      {canCancel(order.status) && user.can("cancel-orders") && (
        <CancelOrder
          orderNumber={order.number}
          isConfirmed={isSetAside(order.status)}
          reportedMissing={reportedMissing}
          action={cancelOrder.bind(null, order.id, order.version)}
        />
      )}
    </div>
  );
}

// Says what an order is waiting for, or who does the next step.
function Note({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
      {children}
    </p>
  );
}
