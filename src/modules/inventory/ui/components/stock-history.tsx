import type { StockChange } from "@/modules/inventory/application/dtos/stock-change.dto";
import { reasonLabels } from "@/modules/inventory/ui/reason-labels";

const dateAndTime = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Europe/London",
});

// Every change to one size and colour, newest first.
export function StockHistory({
  history,
  locations,
}: {
  history: StockChange[];
  locations: { id: string; name: string }[];
}) {
  if (history.length === 0) {
    return (
      <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
        Nothing has changed yet. It started with no stock.
      </p>
    );
  }

  const names = new Map(locations.map(({ id, name }) => [id, name]));

  return (
    <div className="overflow-x-auto rounded-lg border">
      <table className="w-full text-left text-sm whitespace-nowrap">
        <thead className="bg-muted">
          <tr>
            <th className="px-4 py-2 font-medium">When</th>
            <th className="px-4 py-2 font-medium">Location</th>
            <th className="px-4 py-2 text-right font-medium">Change</th>
            <th className="px-4 py-2 text-right font-medium">New number</th>
            <th className="px-4 py-2 font-medium">Reason</th>
            <th className="px-4 py-2 font-medium">Who</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {history.map((change) => (
            <tr key={change.id}>
              <td className="px-4 py-2">
                {dateAndTime.format(change.changedAt)}
              </td>
              <td className="px-4 py-2">{names.get(change.locationId)}</td>
              <td className="px-4 py-2 text-right font-medium tabular-nums">
                {change.quantity > 0
                  ? `+${change.quantity}`
                  : `−${-change.quantity}`}
              </td>
              <td className="px-4 py-2 text-right tabular-nums">
                {change.onHandAfter}
              </td>
              <td className="min-w-40 px-4 py-2 whitespace-normal">
                {reasonLabels[change.reason]}
                {change.note && (
                  <span className="block wrap-anywhere text-muted-foreground">
                    {change.note}
                  </span>
                )}
              </td>
              <td className="px-4 py-2">{change.changedBy}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
