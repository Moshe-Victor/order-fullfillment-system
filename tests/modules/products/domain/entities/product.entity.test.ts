import { expect, test } from "vitest";

import { Product } from "@/modules/products/domain/entities/product.entity";
import { ValidationError } from "@/shared/domain/errors/domain.errors";

import { makeProduct } from "../../fakes";

test("creates a product that can't be changed", () => {
  const product = makeProduct({ name: " Classic T-shirt " });

  expect(product.name).toBe("Classic T-shirt");
  expect(Object.isFrozen(product)).toBe(true);
  expect(Object.isFrozen(product.variants)).toBe(true);
});

test("puts variants in colour order, then from the smallest size to the largest", () => {
  const product = makeProduct({
    variants: [
      ["White", "S"],
      ["Blue", "XL"],
      ["Blue", "XS"],
      ["Blue", "M"],
    ],
  });

  expect(product.variants.map(({ colour, size }) => [colour, size])).toEqual([
    ["Blue", "XS"],
    ["Blue", "M"],
    ["Blue", "XL"],
    ["White", "S"],
  ]);
});

test.each([
  ["an invalid id", { id: "1" }],
  ["a blank name", { name: "  " }],
  ["a blank category", { category: "  " }],
])("rejects %s", (_reason, change) => {
  expect(() => Product.create({ ...makeProduct(), ...change })).toThrow(
    ValidationError,
  );
});

test("changing the price gives a new product and leaves the original alone", () => {
  const product = makeProduct({ pricePence: 1400 });

  const changed = product.withPrice(1550);

  expect(changed).toMatchObject({ id: product.id, pricePence: 1550 });
  expect(changed.variants).toEqual(product.variants);
  expect(product.pricePence).toBe(1400);
});

test.each([1, 1_000_000])("accepts a price of %d pence", (pricePence) => {
  expect(makeProduct().withPrice(pricePence).pricePence).toBe(pricePence);
});

test.each([0, -100, 14.5, 1_000_001, Number.NaN])(
  "rejects a price of %d pence",
  (pricePence) => {
    expect(() => makeProduct().withPrice(pricePence)).toThrow(ValidationError);
  },
);
