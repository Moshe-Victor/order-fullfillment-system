import Link from "next/link";

import type { OrderTransfer } from "@/modules/orders/application/dtos/order-details.dto";

const statusLabels: Record<OrderTransfer["status"], string> = {
  requested: "Requested",
  sent: "On its way",
  received: "Arrived",
  cancelled: "Cancelled",
};

// The transfers that bring an order's items together, and how far each one has got.
export function OrderTransfers({
  transfers,
  canOpen,
}: {
  transfers: OrderTransfer[];
  // Sales staff can see these here, but can't open the Transfers page.
  canOpen: boolean;
}) {
  return (
    <ul
      aria-label="Transfers for this order"
      className="divide-y rounded-lg border text-sm"
    >
      {transfers.map((transfer) => {
        const { id, number, status, fromName, itemCount, missingCount } =
          transfer;

        return (
          <li
            key={id}
            className="flex flex-wrap justify-between gap-x-4 px-4 py-2"
          >
            <span>
              {canOpen ? (
                <Link
                  href={`/transfers/${id}`}
                  className="font-medium underline decoration-muted-foreground/50 underline-offset-4 hover:decoration-current"
                >
                  Transfer {number}
                </Link>
              ) : (
                <span className="font-medium">Transfer {number}</span>
              )}
              : {itemCount} {itemCount === 1 ? "item" : "items"} from {fromName}
            </span>
            <span className="text-muted-foreground">
              {statusLabels[status]}
              {missingCount > 0 && `, ${missingCount} missing`}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
