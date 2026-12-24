import { expect, test } from "vitest";

import { StockLevel } from "@/modules/inventory/domain/entities/stock-level.entity";
import { ValidationError } from "@/shared/domain/errors/domain.errors";

import { shopId, variantId } from "../../fakes";

const valid = { variantId, locationId: shopId, onHand: 10, reserved: 0 };

test.each([
  ["taking off 2", -2, 8],
  ["taking off everything", -10, 0],
  ["adding 5", 5, 15],
])("%s gives a new number and leaves the original alone", (_name, by, now) => {
  const level = StockLevel.create(valid);

  expect(level.changeBy(by).onHand).toBe(now);
  expect(level.onHand).toBe(10);
  expect(Object.isFrozen(level)).toBe(true);
});

test("never goes below zero", () => {
  expect(() => StockLevel.create(valid).changeBy(-11)).toThrow(
    new ValidationError(
      "You can't take off 11, because there are only 10 there.",
    ),
  );
});

test("available is what's there minus what's set aside", () => {
  const level = StockLevel.create({ ...valid, reserved: 3 });

  expect(level.available).toBe(7);
  expect(level.changeBy(-7)).toMatchObject({
    onHand: 3,
    reserved: 3,
    available: 0,
  });
  expect(() => level.changeBy(-8)).toThrow(
    new ValidationError(
      "You can't take off 8. There are 10 there, but 3 of them are set aside for orders or transfers.",
    ),
  );
});

test.each([
  ["an invalid variant", { variantId: "1" }],
  ["an invalid location", { locationId: "1" }],
  ["a number below zero", { onHand: -1 }],
  ["part of an item", { onHand: 1.5 }],
  ["less than none reserved", { reserved: -1 }],
  ["more reserved than there are", { reserved: 11 }],
])("rejects %s", (_reason, change) => {
  expect(() => StockLevel.create({ ...valid, ...change })).toThrow(
    ValidationError,
  );
});
