import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

import { requireAccess } from "@/app/access";
import {
  cancelTransfer,
  checkMissingItems,
  receiveTransfer,
  sendTransfer,
} from "@/app/(signed-in)/transfers/[id]/actions";
import { loadTransfer } from "@/app/(signed-in)/transfers/load-transfer";
import { countMissing } from "@/modules/transfers/domain/transfer-count";
import { CancelTransfer } from "@/modules/transfers/ui/components/cancel-transfer";
import { ReceiveTransfer } from "@/modules/transfers/ui/components/receive-transfer";
import { TransferLines } from "@/modules/transfers/ui/components/transfer-lines";
import { TransferTimeline } from "@/modules/transfers/ui/components/transfer-timeline";
import { reasonLabels, statusLabel } from "@/modules/transfers/ui/labels";
import { NextStep } from "@/shared/forms/next-step";
import { BackLink } from "@/shared/layout/back-link";
import { PageHeading } from "@/shared/layout/page-heading";

export async function generateMetadata({
  params,
}: PageProps<"/transfers/[id]">): Promise<Metadata> {
  const transfer = await loadTransfer((await params).id);

  return { title: `Transfer ${transfer.number}` };
}

export default async function TransferPage({
  params,
}: PageProps<"/transfers/[id]">) {
  const user = await requireAccess("transfers");
  const transfer = await loadTransfer((await params).id);
  const { id, number, status, from, to, lines, order } = transfer;
  const missing = countMissing(lines);

  const itemsNote = {
    requested: `Set aside at ${from.name} until they're sent.`,
    sent: `In transit. They've left ${from.name}, and aren't in ${to.name}'s stock yet.`,
    received:
      order && !order.isCancelled
        ? `Added to the stock at ${to.name}, and set aside for order ${order.number}.`
        : `Added to the stock at ${to.name}.`,
    cancelled: "Cancelled before they were sent, so nothing is set aside.",
  }[status];

  return (
    <div className="max-w-3xl space-y-6">
      <BackLink href="/transfers">All transfers</BackLink>
      <PageHeading
        title={`Transfer ${number}`}
        description={`${from.name} to ${to.name}`}
      />
      <dl className="grid gap-4 rounded-lg border p-4 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-muted-foreground">Status</dt>
          <dd className="font-medium">{statusLabel(status, missing)}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Reason</dt>
          <dd>{reasonLabels[transfer.reason]}</dd>
        </div>
        {order && (
          <div>
            <dt className="text-muted-foreground">Made for</dt>
            <dd>
              <Link
                href={`/orders/${order.id}`}
                className="underline decoration-muted-foreground/50 underline-offset-4 hover:decoration-current"
              >
                Order {order.number}
              </Link>
              {order.isCancelled && ", which has been cancelled"}
            </dd>
          </div>
        )}
      </dl>
      <section className="space-y-3">
        <div>
          <h2 className="text-lg font-medium">Items</h2>
          <p className="text-sm text-muted-foreground">{itemsNote}</p>
        </div>
        <TransferLines lines={lines} hasArrived={status === "received"} />
      </section>
      {status === "requested" &&
        (user.canTransferAt(from.id) ? (
          <NextStep
            button="Mark as sent"
            explanation={`Do this once the items have left. It takes them off the stock at ${from.name}, and the transfer can't be cancelled afterwards.`}
            action={sendTransfer.bind(null, id)}
          />
        ) : (
          <Waiting>Staff at {from.name} send this transfer.</Waiting>
        ))}
      {status === "sent" &&
        (user.canTransferAt(to.id) ? (
          <ReceiveTransfer
            lines={lines}
            locationName={to.name}
            action={receiveTransfer.bind(null, id)}
          />
        ) : (
          <Waiting>
            Staff at {to.name} count the items when they arrive.
          </Waiting>
        ))}
      {transfer.needsCheck &&
        (user.can("check-missing-items") ? (
          <NextStep
            button="Mark as checked"
            explanation={`${missing} of these items didn't arrive, and they aren't in any location's stock. If they turn up, add them on the Stock page. Mark this as checked once you've looked into it.`}
            action={checkMissingItems.bind(null, id)}
          />
        ) : (
          <Waiting>
            The manager has been told that {missing} of these items didn&apos;t
            arrive.
          </Waiting>
        ))}
      <section className="space-y-3">
        <h2 className="text-lg font-medium">Transfer history</h2>
        <TransferTimeline history={transfer.history} />
      </section>
      {status === "requested" &&
        (user.canTransferAt(from.id) || user.canTransferAt(to.id)) && (
          <CancelTransfer
            transferNumber={number}
            fromName={from.name}
            orderNumber={order?.number ?? null}
            action={cancelTransfer.bind(null, id)}
          />
        )}
    </div>
  );
}

// Says who does the next step, when it isn't the person looking.
function Waiting({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
      {children}
    </p>
  );
}
