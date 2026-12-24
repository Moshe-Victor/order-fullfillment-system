import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import { LowStockCounts } from "@/modules/inventory/ui/components/low-stock-counts";

const item = {
  variantId: "a",
  productName: "Classic T-shirt",
  colour: "Blue",
  size: "M",
  code: "TSH-001-BLU-M",
  locationId: "shop",
  available: 1,
  lowStockLevel: 3,
  requested: 0,
  inTransit: 0,
} as const;

test("counts what's low in each location, including those with nothing low", () => {
  render(
    <LowStockCounts
      items={[item, { ...item, variantId: "b" }]}
      locations={[
        { id: "warehouse", name: "Main Warehouse" },
        { id: "shop", name: "High Street Shop" },
      ]}
    />,
  );

  expect(
    screen.getAllByRole("listitem").map(({ textContent }) => textContent),
  ).toEqual(["Main Warehouse0 low", "High Street Shop2 low"]);
});
