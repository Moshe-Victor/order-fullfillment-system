import { expect, test } from "vitest";

import { GetProductUseCase } from "@/modules/products/application/use-cases/get-product.use-case";
import { NotFoundError } from "@/shared/domain/errors/domain.errors";

import { InMemoryProductRepository, makeProduct } from "../../fakes";

const product = makeProduct();
const getProduct = new GetProductUseCase({
  productRepository: new InMemoryProductRepository([product]),
});

test("finds a product by its id", async () => {
  expect(await getProduct.execute(product.id)).toBe(product);
});

test.each(["not-an-id", "30000000-0000-4000-8000-999999999999"])(
  "says a product doesn't exist for the id %s",
  async (id) => {
    await expect(getProduct.execute(id)).rejects.toThrow(NotFoundError);
  },
);
