import { expect, test } from "vitest";

import {
  canCancel,
  checkCanCancel,
  findNextStep,
} from "@/modules/orders/domain/order-progress";
import { orderStatuses } from "@/modules/orders/domain/order-status";
import { ConflictError } from "@/shared/domain/errors/domain.errors";

test("a delivery has one next step at a time, up to delivered", () => {
  expect(
    orderStatuses.map((status) => [status, findNextStep(status, "delivery")]),
  ).toEqual([
    ["draft", null],
    ["confirmed", "picking"],
    ["picking", "packed"],
    ["packed", "dispatched"],
    ["dispatched", "delivered"],
    ["delivered", null],
    ["cancelled", null],
  ]);
});

test("a collection goes from packed straight to the customer", () => {
  expect(findNextStep("packed", "collection")).toBe("delivered");
});

test("an order can be cancelled until it leaves", () => {
  expect(orderStatuses.filter(canCancel)).toEqual([
    "draft",
    "confirmed",
    "picking",
    "packed",
  ]);
  expect(() => checkCanCancel("packed")).not.toThrow();
  expect(() => checkCanCancel("dispatched")).toThrow(ConflictError);
  expect(() => checkCanCancel("cancelled")).toThrow("already been cancelled");
});
