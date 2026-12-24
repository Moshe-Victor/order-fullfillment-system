import { expect, test } from "vitest";

import {
  checkCounts,
  countMissing,
} from "@/modules/transfers/domain/transfer-count";
import { ValidationError } from "@/shared/domain/errors/domain.errors";

const sent = [
  { variantId: "a", quantity: 5 },
  { variantId: "b", quantity: 1 },
];

test.each([
  ["everything", 5, 1],
  ["some", 3, 1],
  ["nothing", 0, 0],
])("%s can arrive", (_name, a, b) => {
  expect(() =>
    checkCounts(sent, [
      { variantId: "b", quantity: b },
      { variantId: "a", quantity: a },
    ]),
  ).not.toThrow();
});

test.each([
  ["an item that wasn't counted", [{ variantId: "a", quantity: 5 }]],
  [
    "an item counted twice",
    [
      { variantId: "a", quantity: 5 },
      { variantId: "a", quantity: 5 },
    ],
  ],
  [
    "more than were sent",
    [
      { variantId: "a", quantity: 6 },
      { variantId: "b", quantity: 1 },
    ],
  ],
  [
    "less than none",
    [
      { variantId: "a", quantity: -1 },
      { variantId: "b", quantity: 1 },
    ],
  ],
  [
    "part of an item",
    [
      { variantId: "a", quantity: 1.5 },
      { variantId: "b", quantity: 1 },
    ],
  ],
])("refuses %s", (_name, counted) => {
  expect(() => checkCounts(sent, counted)).toThrow(ValidationError);
});

test("counts what's missing, once it has been counted", () => {
  expect(
    countMissing([
      { quantity: 5, receivedQuantity: 3 },
      { quantity: 1, receivedQuantity: 0 },
      { quantity: 2, receivedQuantity: 2 },
    ]),
  ).toBe(3);
  expect(countMissing([{ quantity: 5, receivedQuantity: null }])).toBe(0);
});
