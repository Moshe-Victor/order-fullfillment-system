import Link from "next/link";

import type { TransferSummary } from "@/modules/transfers/application/dtos/transfer-summary.dto";

// Tells the manager which transfers arrived with items missing. It goes once they've all been checked.
export function MissingItemsNotice({
  transfers,
}: {
  transfers: TransferSummary[];
}) {
  const flagged = transfers.filter(({ needsCheck }) => needsCheck);
  if (flagged.length === 0) return null;

  return (
    <section
      aria-label="Missing items"
      className="space-y-2 rounded-lg border border-destructive/50 p-4 text-sm"
    >
      <h2 className="text-lg font-medium">Some items didn&apos;t arrive</h2>
      <ul className="space-y-1">
        {flagged.map(({ id, number, fromName, toName, missingCount }) => (
          <li key={id}>
            <Link
              href={`/transfers/${id}`}
              className="font-medium underline decoration-muted-foreground/50 underline-offset-4 hover:decoration-current"
            >
              Transfer {number}
            </Link>
            : {missingCount} missing, from {fromName} to {toName}
          </li>
        ))}
      </ul>
    </section>
  );
}
