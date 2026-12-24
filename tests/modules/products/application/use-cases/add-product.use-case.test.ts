import { expect, test } from "vitest";

import { AddProductUseCase } from "@/modules/products/application/use-cases/add-product.use-case";
import {
  ConflictError,
  ValidationError,
} from "@/shared/domain/errors/domain.errors";

import { InMemoryProductRepository, makeProduct } from "../../fakes";

function setUp() {
  const productRepository = new InMemoryProductRepository([
    makeProduct({ number: 7, name: "Classic T-shirt" }),
  ]);
  let ids = 0;

  return {
    productRepository,
    addProduct: new AddProductUseCase({
      productRepository,
      idGenerator: {
        generate: () =>
          `40000000-0000-4000-8000-${String(ids++).padStart(12, "0")}`,
      },
    }),
  };
}

const beltInput = {
  name: " Plaited Belt ",
  category: "Belts",
  pricePence: 1850,
  colours: ["Navy", "Black"],
  sizes: ["S", "M"],
};

test("adds every chosen colour and size, with the next product number in each code", async () => {
  const { productRepository, addProduct } = setUp();

  const product = await addProduct.execute(beltInput);

  expect(product).toMatchObject({ name: "Plaited Belt", pricePence: 1850 });
  expect(product.variants.map(({ code }) => code)).toEqual([
    "BEL-008-BLK-S",
    "BEL-008-BLK-M",
    "BEL-008-NVY-S",
    "BEL-008-NVY-M",
  ]);
  expect(await productRepository.findById(product.id)).toBe(product);
});

test("uses ONE in the code of something with one size", async () => {
  const { addProduct } = setUp();

  const { variants } = await addProduct.execute({
    ...beltInput,
    category: "Hats",
    colours: ["Red"],
    sizes: ["One size"],
  });

  expect(variants.map(({ code }) => code)).toEqual(["HAT-008-RED-ONE"]);
});

test.each([
  ["a blank name", { name: " " }, ValidationError],
  ["an unknown category", { category: "Spacesuits" }, ValidationError],
  ["no colours", { colours: [] }, ValidationError],
  ["an unknown colour", { colours: ["Octarine"] }, ValidationError],
  ["no sizes", { sizes: [] }, ValidationError],
  ["a size from another category", { sizes: ["32"] }, ValidationError],
  ["a price of nothing", { pricePence: 0 }, ValidationError],
  ["a name that's taken", { name: "classic t-shirt" }, ConflictError],
])("adds nothing when given %s", async (_name, change, error) => {
  const { productRepository, addProduct } = setUp();

  await expect(addProduct.execute({ ...beltInput, ...change })).rejects.toThrow(
    error,
  );
  expect(await productRepository.findAll()).toHaveLength(1);
});
