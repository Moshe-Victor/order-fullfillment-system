import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import { Location } from "@/modules/inventory/domain/entities/location.entity";
import { LocationList } from "@/modules/inventory/ui/components/location-list";

test("shows each location's name, kind and number of items", () => {
  render(
    <LocationList
      locations={[
        Location.create({
          id: "10000000-0000-4000-8000-000000000002",
          name: "High Street",
          kind: "shop",
        }),
      ]}
      counts={{ "10000000-0000-4000-8000-000000000002": 1250 }}
    />,
  );

  expect(screen.getByRole("listitem")).toHaveTextContent(
    "High StreetShop1,250items",
  );
});

test("says so when there are no locations", () => {
  render(<LocationList locations={[]} counts={{}} />);

  expect(
    screen.getByText("There are no locations in the database yet."),
  ).toBeInTheDocument();
});
