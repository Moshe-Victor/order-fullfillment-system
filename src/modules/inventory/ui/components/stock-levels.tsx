import type { StockItem } from "@/modules/inventory/application/dtos/stock-item.dto";

// The numbers for one size and colour in each location.
export function StockLevels({
  item,
  locations,
}: {
  item: Pick<StockItem, "onHand" | "reserved" | "inTransit" | "lowStockLevel">;
  locations: { id: string; name: string }[];
}) {
  return (
    <div className="space-y-2">
      <div className="overflow-x-auto rounded-lg border">
        <table
          aria-label="Stock in each location"
          className="w-full text-left text-sm"
        >
          <thead className="bg-muted">
            <tr>
              <th className="px-4 py-2 font-medium">Location</th>
              <th className="px-4 py-2 text-right font-medium">On hand</th>
              <th className="px-4 py-2 text-right font-medium">Reserved</th>
              <th className="px-4 py-2 text-right font-medium">Available</th>
              <th className="px-4 py-2 text-right font-medium">In transit</th>
              <th className="px-4 py-2 text-right font-medium">Low at</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {locations.map(({ id, name }) => {
              const onHand = item.onHand[id] ?? 0;
              const reserved = item.reserved[id] ?? 0;

              return (
                <tr key={id}>
                  <td className="px-4 py-2 font-medium">{name}</td>
                  <td className="px-4 py-2 text-right tabular-nums">
                    {onHand}
                  </td>
                  <td className="px-4 py-2 text-right tabular-nums">
                    {reserved}
                  </td>
                  <td className="px-4 py-2 text-right font-semibold tabular-nums">
                    {onHand - reserved}
                  </td>
                  <td className="px-4 py-2 text-right tabular-nums">
                    {item.inTransit[id] ?? 0}
                  </td>
                  <td className="px-4 py-2 text-right tabular-nums">
                    {item.lowStockLevel[id] ?? 0}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="text-sm text-muted-foreground">
        On hand is what&apos;s physically there. Reserved is set aside for
        confirmed orders and requested transfers. Available is what you can
        still promise. In transit is on its way there from another location. Low
        at is the available number that puts it on the low-stock list.
      </p>
    </div>
  );
}
