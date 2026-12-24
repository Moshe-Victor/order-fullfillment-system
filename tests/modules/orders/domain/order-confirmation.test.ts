import { expect, test } from "vitest";

import {
  checkCanConfirm,
  describeShortage,
  findShortages,
} from "@/modules/orders/domain/order-confirmation";
import { ConflictError } from "@/shared/domain/errors/domain.errors";

const line = {
  productName: "Classic T-shirt",
  colour: "Blue",
  size: "M",
  quantity: 2,
  available: 2,
};
const short = { ...line, size: "S", available: 1 };

test("a draft can be confirmed when there's exactly enough of everything", () => {
  expect(() => checkCanConfirm("draft", [line])).not.toThrow();
});

test("one item being short is enough to stop it", () => {
  expect(() => checkCanConfirm("draft", [line, short])).toThrow(ConflictError);
  expect(findShortages([line, short])).toEqual([short]);
  expect(describeShortage(short)).toBe(
    "Classic T-shirt, Blue, S: needs 2, and 1 available",
  );
});

test("an order can only be confirmed once", () => {
  expect(() => checkCanConfirm("confirmed", [line])).toThrow(ConflictError);
  expect(() => checkCanConfirm("cancelled", [line])).toThrow(ConflictError);
});
