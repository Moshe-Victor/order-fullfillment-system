import type { TransferStepRecord } from "@/modules/transfers/application/dtos/transfer-details.dto";
import { stepLabels } from "@/modules/transfers/ui/labels";
import { formatDateAndTime } from "@/shared/lib/dates";

// Each step a transfer has been through, oldest first, with who did it and when.
export function TransferTimeline({
  history,
}: {
  history: TransferStepRecord[];
}) {
  return (
    <ol
      aria-label="Transfer history"
      className="divide-y rounded-lg border text-sm"
    >
      {history.map(({ step, by, at }) => (
        <li
          key={step}
          className="flex flex-wrap justify-between gap-x-4 px-4 py-2"
        >
          <span className="font-medium">{stepLabels[step]}</span>
          <span className="text-muted-foreground">
            {by}, {formatDateAndTime(at)}
          </span>
        </li>
      ))}
    </ol>
  );
}
