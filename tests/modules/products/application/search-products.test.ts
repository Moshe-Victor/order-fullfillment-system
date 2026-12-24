import { expect, test } from "vitest";

import { searchProducts } from "@/modules/products/application/search-products";
import { ListProductsUseCase } from "@/modules/products/application/use-cases/list-products.use-case";

import { InMemoryProductRepository, makeProduct } from "../fakes";

const products = await new ListProductsUseCase({
  productRepository: new InMemoryProductRepository([
    makeProduct({ number: 1, name: "Classic T-shirt" }),
    makeProduct({
      number: 2,
      name: "Linen Shirt",
      category: "Shirts",
      variants: [
        ["White", "L"],
        ["Teal", "XL"],
      ],
    }),
    makeProduct({
      number: 3,
      name: "Slim Jeans",
      category: "Jeans",
      variants: [["Blue", "32"]],
    }),
  ]),
}).execute();

test.each([
  ["", ["Classic T-shirt", "Linen Shirt", "Slim Jeans"]],
  ["   ", ["Classic T-shirt", "Linen Shirt", "Slim Jeans"]],
  ["T-shirt", ["Classic T-shirt"]],
  ["tshirt", ["Classic T-shirt"]],
  ["t shirt", ["Classic T-shirt"]],
  ["T-SHIRTS", ["Classic T-shirt"]],
  ["shirt", ["Classic T-shirt", "Linen Shirt"]],
  ["blue", ["Classic T-shirt", "Slim Jeans"]],
  ["jeans blue 32", ["Slim Jeans"]],
  ["l", ["Linen Shirt"]],
  ["TSH-001-BLU-M", ["Classic T-shirt"]],
  ["tsh-002", ["Linen Shirt"]],
  ["blue linen", []],
])('searching for "%s" finds %j', (search, names) => {
  expect(searchProducts(products, search).map(({ name }) => name)).toEqual(
    names,
  );
});
