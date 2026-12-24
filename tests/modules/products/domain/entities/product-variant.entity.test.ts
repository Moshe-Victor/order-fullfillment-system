import { expect, test } from "vitest";

import { ProductVariant } from "@/modules/products/domain/entities/product-variant.entity";
import { ValidationError } from "@/shared/domain/errors/domain.errors";

const valid = {
  id: "30000000-0000-4000-8000-000000000001",
  code: "TSH-001-BLU-M",
  size: "M",
  colour: "Blue",
};

test("creates a variant that can't be changed", () => {
  const variant = ProductVariant.create(valid);

  expect(variant).toMatchObject(valid);
  expect(Object.isFrozen(variant)).toBe(true);
});

test.each([
  ["an invalid id", { id: "1" }],
  ["a blank code", { code: " " }],
  ["an unknown size", { size: "Huge" }],
  ["a blank colour", { colour: " " }],
])("rejects %s", (_reason, change) => {
  expect(() => ProductVariant.create({ ...valid, ...change })).toThrow(
    ValidationError,
  );
});
