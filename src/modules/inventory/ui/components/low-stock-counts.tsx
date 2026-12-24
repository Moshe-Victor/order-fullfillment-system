import type { LowStockItem } from "@/modules/inventory/application/dtos/low-stock-item.dto";
import { OverviewCard } from "@/shared/layout/overview-card";

// How many sizes and colours are running low in each location.
export function LowStockCounts({
  items,
  locations,
}: {
  items: LowStockItem[];
  locations: { id: string; name: string }[];
}) {
  return (
    <OverviewCard
      title="Low stock"
      count={items.length}
      emptyText="Nothing is low."
      link={{ href: "/stock/low", text: "See low stock" }}
    >
      {locations.map(({ id, name }) => (
        <li key={id} className="flex justify-between gap-4 py-2">
          <span className="font-medium">{name}</span>
          <span className="shrink-0 tabular-nums">
            {items
              .filter(({ locationId }) => locationId === id)
              .length.toLocaleString("en-GB")}{" "}
            low
          </span>
        </li>
      ))}
    </OverviewCard>
  );
}
