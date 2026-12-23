import { expect, test } from "vitest";

import { ListLocationsUseCase } from "@/modules/inventory/application/use-cases/list-locations.use-case";
import { Location } from "@/modules/inventory/domain/entities/location.entity";

test("lists the warehouse first, then the shops in name order", async () => {
  const stored = [
    ["Riverside Shop", "shop"],
    ["Main Warehouse", "warehouse"],
    ["High Street Shop", "shop"],
  ].map(([name, kind], index) =>
    Location.create({
      id: `10000000-0000-4000-8000-00000000000${index}`,
      name,
      kind,
    }),
  );
  const listLocations = new ListLocationsUseCase({
    locationRepository: { findAll: async () => stored },
  });

  const locations = await listLocations.execute();

  expect(locations.map(({ name }) => name)).toEqual([
    "Main Warehouse",
    "High Street Shop",
    "Riverside Shop",
  ]);
});
