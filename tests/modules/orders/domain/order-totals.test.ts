import { expect, test } from "vitest";

import { calculateOrderTotals } from "@/modules/orders/domain/order-totals";

test("adds up a delivery: items, £3.95 delivery and the VAT inside the total", () => {
  // 2 T-shirts at £14.00 and jeans at £45.00.
  const lines = [
    { unitPricePence: 1400, quantity: 2 },
    { unitPricePence: 4500, quantity: 1 },
  ];

  expect(calculateOrderTotals("delivery", lines)).toEqual({
    itemsPence: 7300,
    deliveryPence: 395,
    totalPence: 7695,
    // £76.95 / 6 is £12.825, which rounds up.
    vatPence: 1283,
  });
});

test("collecting from a shop is free", () => {
  expect(
    calculateOrderTotals("collection", [
      { unitPricePence: 12000, quantity: 1 },
    ]),
  ).toEqual({
    itemsPence: 12000,
    deliveryPence: 0,
    totalPence: 12000,
    vatPence: 2000,
  });
});

test.each([
  [1, 0],
  [2, 0],
  [3, 1],
  [100, 17],
  [1999, 333],
])(
  "the VAT in %i pence is %i, to the nearest penny",
  (unitPricePence, vatPence) => {
    expect(
      calculateOrderTotals("collection", [{ unitPricePence, quantity: 1 }])
        .vatPence,
    ).toBe(vatPence);
  },
);

test("a large order doesn't lose a penny", () => {
  const lines = Array.from({ length: 100 }, () => ({
    unitPricePence: 999_999,
    quantity: 999,
  }));

  expect(calculateOrderTotals("collection", lines).totalPence).toBe(
    99_899_900_100,
  );
});
