import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import {
  CancelOrder,
  type CancelOrderState,
} from "@/modules/orders/ui/components/cancel-order";

test("asks before cancelling, and shows why if it's refused", async () => {
  const action = vi.fn(async (): Promise<CancelOrderState> => ({
    error: "This order has already left.",
  }));
  render(
    <CancelOrder
      orderNumber={1001}
      isConfirmed
      reportedMissing={false}
      action={action}
    />,
  );

  fireEvent.click(screen.getByRole("button", { name: "Cancel order" }));
  expect(
    screen.getByText(/can then be promised to other orders/),
  ).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Keep the order" }));
  fireEvent.click(screen.getByRole("button", { name: "Cancel order" }));
  expect(action).not.toHaveBeenCalled();

  fireEvent.click(
    screen.getByRole("button", { name: "Yes, cancel this order" }),
  );
  expect(await screen.findByRole("alert")).toHaveTextContent("already left");
  expect(action).toHaveBeenCalledOnce();
});
