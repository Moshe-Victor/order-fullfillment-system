import { expect, test } from "vitest";

import { ListProductsUseCase } from "@/modules/products/application/use-cases/list-products.use-case";

import { InMemoryProductRepository, makeProduct } from "../../fakes";

test("lists products in name order, with each colour and size once", async () => {
  const listProducts = new ListProductsUseCase({
    productRepository: new InMemoryProductRepository([
      makeProduct({ number: 1, name: "Wool Scarf" }),
      makeProduct({
        number: 2,
        name: "Classic T-shirt",
        variants: [
          ["White", "M"],
          ["White", "S"],
          ["Blue", "M"],
          ["Blue", "S"],
        ],
      }),
    ]),
  });

  const products = await listProducts.execute();

  expect(products.map(({ name }) => name)).toEqual([
    "Classic T-shirt",
    "Wool Scarf",
  ]);
  expect(products[0]).toMatchObject({
    pricePence: 1400,
    colours: ["Blue", "White"],
    sizes: ["S", "M"],
  });
  expect(products[0].codes).toHaveLength(4);
});
