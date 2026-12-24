import type { TransferSummary } from "@/modules/transfers/application/dtos/transfer-summary.dto";
import { OverviewCard, OverviewItem } from "@/shared/layout/overview-card";

// The transfers that have left one location and haven't arrived at the other.
export function TransfersInTransit({
  transfers,
}: {
  transfers: TransferSummary[];
}) {
  const inTransit = transfers.filter(({ status }) => status === "sent");

  return (
    <OverviewCard
      title="Transfers in transit"
      count={inTransit.length}
      emptyText="No stock is on its way between locations."
      link={{ href: "/transfers", text: "See all transfers" }}
    >
      {inTransit.map(({ id, number, fromName, toName, itemCount }) => (
        <OverviewItem
          key={id}
          href={`/transfers/${id}`}
          name={`Transfer ${number}`}
          detail={`${fromName} to ${toName}`}
          note={itemCount === 1 ? "1 item" : `${itemCount} items`}
        />
      ))}
    </OverviewCard>
  );
}
