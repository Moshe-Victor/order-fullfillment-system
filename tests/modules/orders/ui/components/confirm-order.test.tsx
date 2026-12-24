import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import {
  ConfirmOrder,
  type ConfirmOrderState,
} from "@/modules/orders/ui/components/confirm-order";

const details = {
  totalPence: 3195,
  locationName: "Main Warehouse",
  transfers: [],
};

test("confirms the order, and shows why if it's refused", async () => {
  const action = vi.fn(async (): Promise<ConfirmOrderState> => ({
    error: "A price has just changed.",
  }));
  render(<ConfirmOrder {...details} shortages={[]} action={action} />);
  expect(screen.getByText(/has paid £31.95/)).toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: "Confirm order" }));

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "A price has just changed.",
  );
  expect(action).toHaveBeenCalledOnce();
});

test("lists what's short instead of offering to confirm", () => {
  render(
    <ConfirmOrder
      {...details}
      shortages={["Classic T-shirt, Blue, M: needs 2, and 1 available"]}
      action={vi.fn()}
    />,
  );

  expect(screen.getByRole("listitem")).toHaveTextContent("needs 2");
  expect(screen.queryByRole("button")).not.toBeInTheDocument();
});

test("says what has to come from another location first", () => {
  render(
    <ConfirmOrder
      {...details}
      shortages={[]}
      transfers={["1 × Classic T-shirt, Blue, M, from High Street Shop"]}
      action={vi.fn()}
    />,
  );

  expect(
    screen.getByRole("list", { name: "Coming from other locations" }),
  ).toHaveTextContent("from High Street Shop");
  expect(
    screen.getByRole("button", { name: "Confirm order" }),
  ).toBeInTheDocument();
});
