import { expect, test } from "vitest";

import { ChangeProductPriceUseCase } from "@/modules/products/application/use-cases/change-product-price.use-case";
import {
  NotFoundError,
  ValidationError,
} from "@/shared/domain/errors/domain.errors";

import { InMemoryProductRepository, makeProduct } from "../../fakes";

function setUp() {
  const shirt = makeProduct({ number: 1, pricePence: 1400 });
  const scarf = makeProduct({ number: 2, pricePence: 2200 });
  const productRepository = new InMemoryProductRepository([shirt, scarf]);

  return {
    shirt,
    scarf,
    productRepository,
    changePrice: new ChangeProductPriceUseCase({ productRepository }),
  };
}

test("saves the new price, for that product only", async () => {
  const { shirt, scarf, productRepository, changePrice } = setUp();

  await changePrice.execute({ productId: shirt.id, pricePence: 1550 });

  expect(await productRepository.findById(shirt.id)).toMatchObject({
    pricePence: 1550,
  });
  expect(await productRepository.findById(scarf.id)).toBe(scarf);
});

test("keeps the old price when the new one isn't allowed", async () => {
  const { shirt, productRepository, changePrice } = setUp();

  await expect(
    changePrice.execute({ productId: shirt.id, pricePence: 0 }),
  ).rejects.toThrow(ValidationError);
  expect(await productRepository.findById(shirt.id)).toBe(shirt);
});

test("says so when the product doesn't exist", async () => {
  const { changePrice } = setUp();

  await expect(
    changePrice.execute({
      productId: "30000000-0000-4000-8000-999999999999",
      pricePence: 1550,
    }),
  ).rejects.toThrow(NotFoundError);
});
