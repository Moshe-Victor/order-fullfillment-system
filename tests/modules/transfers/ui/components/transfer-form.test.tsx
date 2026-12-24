import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { expect, test, vi } from "vitest";

import {
  TransferForm,
  type TransferFormState,
} from "@/modules/transfers/ui/components/transfer-form";

import { belt, shop, tshirt, warehouse } from "../../fakes";

function setUp(start: { toLocationId?: string; variantId?: string } = {}) {
  const action = vi.fn(async (): Promise<TransferFormState> => ({
    error: "Something needs correcting.",
  }));
  render(
    <TransferForm
      choices={{ locations: [warehouse, shop], items: [tshirt, belt] }}
      {...start}
      action={action}
    />,
  );

  return action;
}

test("opened from the low-stock list, it only needs a quantity", async () => {
  const action = setUp({
    toLocationId: shop.id,
    variantId: tshirt.variantId,
  });

  fireEvent.change(
    screen.getByLabelText("Quantity of Classic T-shirt, Blue, M"),
    { target: { value: "5" } },
  );
  fireEvent.click(screen.getByRole("button", { name: "Request transfer" }));

  await waitFor(() =>
    expect(action).toHaveBeenCalledWith(
      {},
      {
        fromLocationId: warehouse.id,
        toLocationId: shop.id,
        reason: "shop-running-low",
        items: [{ variantId: tshirt.variantId, quantity: 5 }],
      },
    ),
  );
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Something needs correcting.",
  );
});

test("shows what the sending location can spare, and never offers it as the destination", () => {
  setUp();
  fireEvent.change(screen.getByLabelText("Find an item to add"), {
    target: { value: "belt" },
  });
  fireEvent.click(screen.getByRole("button", { name: /Plaited Belt/ }));
  expect(
    screen.getByText("10 available at Main Warehouse"),
  ).toBeInTheDocument();

  fireEvent.change(screen.getByLabelText("To"), { target: { value: shop.id } });
  fireEvent.change(screen.getByLabelText("From"), {
    target: { value: shop.id },
  });

  expect(
    screen.getByText("3 available at High Street Shop"),
  ).toBeInTheDocument();
  expect(screen.getByLabelText("To")).toHaveValue("");
  expect(
    within(screen.getByLabelText("To"))
      .getAllByRole("option")
      .map(({ textContent }) => textContent),
  ).toEqual(["Choose a location", "Main Warehouse"]);
});
