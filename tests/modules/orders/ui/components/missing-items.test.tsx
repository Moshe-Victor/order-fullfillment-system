import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import { ReplaceMissingItems } from "@/modules/orders/ui/components/replace-missing-items";
import { ReportMissingItems } from "@/modules/orders/ui/components/report-missing-items";

import { belt, mediumTshirt, warehouse } from "../../fakes";

test("staff only count what should be there, and what they typed is sent", async () => {
  const action = vi.fn(async () => ({ error: "Try again." }));
  const supply = { quantity: 2, missingQuantity: 0 };
  render(
    <ReportMissingItems
      lines={[
        { ...mediumTshirt, ...supply, reservedQuantity: 2, comingQuantity: 0 },
        { ...belt, ...supply, reservedQuantity: 0, comingQuantity: 2 },
      ]}
      locationName="High Street Shop"
      action={action}
    />,
  );

  fireEvent.click(screen.getByRole("button", { name: "Can't find an item?" }));
  expect(screen.queryByLabelText(/Plaited Belt/)).not.toBeInTheDocument();
  fireEvent.change(screen.getByLabelText(/How many are missing of Classic/), {
    target: { value: "1" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Tell the manager" }));

  expect(await screen.findByRole("alert")).toHaveTextContent("Try again.");
  expect(action).toHaveBeenCalledWith({}, [
    { variantId: mediumTshirt.variantId, quantity: 1 },
  ]);
});

test("the manager chooses a location for the items that some location has", async () => {
  const action = vi.fn(async () => ({ error: "Try again." }));
  render(
    <ReplaceMissingItems
      explanation="Choose where to get them."
      items={[
        {
          variantId: mediumTshirt.variantId,
          name: "Classic T-shirt",
          quantity: 1,
          sources: [{ id: warehouse.id, name: "Main Warehouse", available: 4 }],
        },
        {
          variantId: belt.variantId,
          name: "Plaited Belt",
          quantity: 1,
          sources: [],
        },
      ]}
      action={action}
    />,
  );

  expect(screen.getByText("No other location has any")).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("Where to get Classic T-shirt"), {
    target: { value: warehouse.id },
  });
  fireEvent.click(
    screen.getByRole("button", { name: "Get the missing items" }),
  );

  expect(await screen.findByRole("alert")).toHaveTextContent("Try again.");
  expect(action).toHaveBeenCalledWith({}, [
    { variantId: mediumTshirt.variantId, fromLocationId: warehouse.id },
  ]);
});
