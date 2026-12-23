import { Store, Warehouse } from "lucide-react";

import type {
  Location,
  LocationKind,
} from "@/modules/inventory/domain/entities/location.entity";

const kinds = {
  warehouse: { label: "Warehouse", icon: Warehouse },
  shop: { label: "Shop", icon: Store },
} satisfies Record<LocationKind, unknown>;

export function LocationList({ locations }: { locations: Location[] }) {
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
          </li>
        );
      })}
    </ul>
  );
}
