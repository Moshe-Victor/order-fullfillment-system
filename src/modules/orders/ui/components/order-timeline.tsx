import type { OrderHistoryEntry } from "@/modules/orders/application/dtos/order-details.dto";
import type { OrderMethod } from "@/modules/orders/domain/order-totals";
import { stepLabel } from "@/modules/orders/ui/labels";
import { formatDateAndTime } from "@/shared/lib/dates";

// Each step an order has been through, oldest first, with who did it and when.
export function OrderTimeline({
  method,
  createdBy,
  createdAt,
  history,
}: {
  method: OrderMethod;
  createdBy: string;
  createdAt: Date;
  history: OrderHistoryEntry[];
}) {
  const steps = [
    { label: "Created", by: createdBy, at: createdAt },
    ...history.map(({ step, by, at }) => ({
      label: stepLabel(step, method),
      by,
      at,
    })),
  ];

  return (
    <ol
      aria-label="Order history"
      className="divide-y rounded-lg border text-sm"
    >
      {steps.map(({ label, by, at }, index) => (
        <li
          // Items can go missing more than once, so the label isn't enough.
          key={index}
          className="flex flex-wrap justify-between gap-x-4 px-4 py-2"
        >
          <span className="font-medium">{label}</span>
          <span className="text-muted-foreground">
            {by}, {formatDateAndTime(at)}
          </span>
        </li>
      ))}
    </ol>
  );
}
