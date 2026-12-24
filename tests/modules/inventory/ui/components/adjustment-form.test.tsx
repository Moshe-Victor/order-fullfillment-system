import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, test } from "vitest";

import { AdjustmentForm } from "@/modules/inventory/ui/components/adjustment-form";

import { shopId, warehouseId } from "../../fakes";

const locations = [
  { id: warehouseId, name: "Main Warehouse" },
  { id: shopId, name: "High Street Shop" },
];

function reasons() {
  return within(screen.getByLabelText("Reason"))
    .getAllByRole("option")
    .map(({ textContent }) => textContent);
}

test("only offers the reasons that fit adding or taking off", () => {
  render(<AdjustmentForm locations={locations} action={async () => ({})} />);

  expect(reasons()).toEqual([
    "Choose a reason",
    "Sold in shop",
    "Damaged",
    "Miscounted",
  ]);

  fireEvent.click(screen.getByLabelText("Add"));

  expect(reasons()).toEqual([
    "Choose a reason",
    "New stock arrived",
    "Miscounted",
  ]);
});

test("keeps what was typed after a mistake, and empties the number after saving", async () => {
  render(
    <AdjustmentForm
      locations={locations}
      action={async (_state, form) =>
        form.get("quantity") === "2"
          ? { message: "Saved." }
          : { error: "There aren't that many." }
      }
    />,
  );
  const quantity = screen.getByLabelText("How many");
  const save = screen.getByRole("button", { name: "Save adjustment" });
  fireEvent.change(screen.getByLabelText("Reason"), {
    target: { value: "damaged" },
  });

  fireEvent.change(quantity, { target: { value: "99" } });
  fireEvent.click(save);
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "There aren't that many.",
  );
  expect(quantity).toHaveValue("99");

  fireEvent.change(quantity, { target: { value: "2" } });
  fireEvent.click(save);
  expect(await screen.findByRole("status")).toHaveTextContent("Saved.");
  expect(quantity).toHaveValue("");
});
