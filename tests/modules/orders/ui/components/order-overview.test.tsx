import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import type { OrderSummary } from "@/modules/orders/application/dtos/order-summary.dto";
import { ConfirmedValue } from "@/modules/orders/ui/components/confirmed-value";
import { HeldUpOrders } from "@/modules/orders/ui/components/held-up-orders";

const order: OrderSummary = {
  id: "60000000-0000-4000-8000-000000000001",
  number: 1001,
  status: "confirmed",
  customerName: "Amelia Wright",
  method: "delivery",
  sendingLocationName: "Main Warehouse",
  createdAt: new Date("2026-12-24T12:00:00Z"),
  confirmedAt: new Date("2026-12-24T12:30:00Z"),
  supplyState: "waiting",
  itemCount: 2,
  totalPence: 3195,
};

test("shows the value of confirmed orders in pounds", () => {
  render(
    <ConfirmedValue
      confirmedToday={{ orderCount: 1, totalPence: 3195 }}
      confirmedInLastSevenDays={{ orderCount: 40, totalPence: 123450 }}
    />,
  );

  expect(
    screen.getAllByRole("definition").map(({ textContent }) => textContent),
  ).toEqual(["£31.951 order", "£1,234.5040 orders"]);
});

test("links to each held-up order and says why it's held up", () => {
  render(
    <HeldUpOrders
      orders={[
        { ...order, id: "a", number: 1002, supplyState: "items-missing" },
        order,
      ]}
    />,
  );

  const [missing, waiting] = screen.getAllByRole("listitem");
  expect(missing).toHaveTextContent("Order 1002Amelia WrightItems missing");
  expect(waiting).toHaveTextContent("Order 1001Amelia WrightWaiting for stock");
  expect(screen.getByRole("link", { name: "Order 1001" })).toHaveAttribute(
    "href",
    `/orders/${order.id}`,
  );
});

test("says so when no orders are held up", () => {
  render(<HeldUpOrders orders={[]} />);

  expect(
    screen.getByText("No orders are waiting for stock or missing items."),
  ).toBeInTheDocument();
});
