import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { expect, test, vi } from "vitest";

import {
  OrderForm,
  type OrderFormState,
} from "@/modules/orders/ui/components/order-form";

import {
  amelia,
  belt,
  ben,
  mediumTshirt,
  shop,
  smallTshirt,
  warehouse,
} from "../../fakes";

function setUp(customerId?: string) {
  const action = vi.fn(async (): Promise<OrderFormState> => ({
    error: "Something needs correcting.",
  }));
  render(
    <OrderForm
      choices={{
        customers: [amelia, ben],
        locations: [warehouse, shop],
        items: [smallTshirt, mediumTshirt, belt],
      }}
      customerId={customerId}
      action={action}
    />,
  );

  return action;
}

function find(label: string, search: string, choice: RegExp) {
  fireEvent.change(screen.getByLabelText(label), { target: { value: search } });
  fireEvent.click(screen.getByRole("button", { name: choice }));
}

function totals() {
  return within(screen.getByLabelText("Order total"))
    .getAllByRole("definition")
    .map(({ textContent }) => textContent);
}

test("the total and VAT follow what's in the order", () => {
  setUp(amelia.id);
  expect(totals()).toEqual(["£0.00", "£3.95", "£3.95", "£0.66"]);

  find("Find an item to add", "tshirt blue m", /Classic T-shirt/);
  expect(totals()).toEqual(["£14.00", "£3.95", "£17.95", "£2.99"]);

  // Choosing it again adds one more.
  fireEvent.click(
    screen.getByRole("button", { name: /Classic T-shirt, Blue, M\s*£/ }),
  );
  expect(
    screen.getByLabelText("Quantity of Classic T-shirt, Blue, M"),
  ).toHaveValue(2);

  fireEvent.click(screen.getByLabelText("Collect from shop"));
  expect(totals()).toEqual(["£28.00", "Free", "£28.00", "£4.67"]);

  fireEvent.click(
    screen.getByRole("button", { name: "Remove Classic T-shirt, Blue, M" }),
  );
  expect(screen.getByText("Nothing added yet.")).toBeInTheDocument();
});

test("choosing a customer fills in their address, and it's all sent and kept", async () => {
  const action = setUp();
  find("Find a customer", "amelia", /Amelia Wright/);
  expect(screen.getByLabelText("Town or city")).toHaveValue("Leeds");

  fireEvent.change(screen.getByLabelText("Town or city"), {
    target: { value: "York" },
  });
  find("Find an item to add", "belt", /Plaited Belt/);
  fireEvent.click(screen.getByRole("button", { name: "Save draft order" }));

  await waitFor(() =>
    expect(action).toHaveBeenCalledWith(
      {},
      {
        customerId: amelia.id,
        method: "delivery",
        sendingLocationId: warehouse.id,
        address: { ...amelia.address, town: "York" },
        items: [{ variantId: belt.variantId, quantity: 1 }],
      },
    ),
  );
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Something needs correcting.",
  );
  expect(screen.getByLabelText("Town or city")).toHaveValue("York");
});

test("only shops can be chosen for a collection", () => {
  setUp(ben.id);
  fireEvent.click(screen.getByLabelText("Collect from shop"));

  expect(
    within(screen.getByLabelText("Collect from"))
      .getAllByRole("option")
      .map(({ textContent }) => textContent),
  ).toEqual(["Choose a shop", "High Street Shop"]);
});
