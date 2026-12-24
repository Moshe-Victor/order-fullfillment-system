import { Store, Warehouse } from "lucide-react";

import type {
  Location,
  LocationKind,
} from "@/modules/inventory/domain/entities/location.entity";

const kinds = {
  warehouse: { label: "Warehouse", icon: Warehouse },
  shop: { label: "Shop", icon: Store },
} satisfies Record<LocationKind, unknown>;

// Each location, with how many items it holds.
export function LocationList({
  locations,
  counts,
}: {
  locations: Location[];
  // By the location's id.
  counts: Record<string, number>;
}) {
  if (locations.length === 0) {
    return (
      <p className="rounded-lg border border-dashed p-12 text-center text-sm text-muted-foreground">
        There are no locations in the database yet.
      </p>
    );
  }

  return (
    <ul
      aria-label="Locations"
      className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
    >
      {locations.map(({ id, name, kind }) => {
        const { label, icon: Icon } = kinds[kind];

        return (
          <li
            key={id}
            className="flex items-center gap-4 rounded-lg border bg-card p-4 text-card-foreground"
          >
            <div className="rounded-md bg-muted p-2.5">
              <Icon className="size-5" aria-hidden="true" />
            </div>
            <div className="min-w-0 wrap-anywhere">
              <p className="font-medium">{name}</p>
              <p className="text-sm text-muted-foreground">{label}</p>
            </div>
            <p className="ml-auto text-right">
              <span className="block text-xl font-semibold tabular-nums">
                {(counts[id] ?? 0).toLocaleString("en-GB")}
              </span>
              <span className="text-sm text-muted-foreground">
                {counts[id] === 1 ? "item" : "items"}
              </span>
            </p>
          </li>
        );
      })}
    </ul>
  );
}
