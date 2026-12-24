import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import { PriceForm } from "@/modules/products/ui/components/price-form";

test("shows what went wrong and keeps what was typed", async () => {
  render(
    <PriceForm
      price="14.00"
      action={async (_state, form) => ({
        price: String(form.get("price")),
        error: "Enter a price in pounds, such as 14.50.",
      })}
    />,
  );
  const price = screen.getByLabelText("New price in pounds, including VAT");
  expect(price).toHaveValue("14.00");

  fireEvent.change(price, { target: { value: "14,50" } });
  fireEvent.click(screen.getByRole("button", { name: "Save price" }));

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Enter a price in pounds, such as 14.50.",
  );
  expect(price).toHaveValue("14,50");
});
