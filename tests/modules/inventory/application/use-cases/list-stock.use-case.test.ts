import { expect, test } from "vitest";

import { ListStockUseCase } from "@/modules/inventory/application/use-cases/list-stock.use-case";

import {
  InMemoryStockRepository,
  makeStockItem,
  shopId,
  warehouseId,
} from "../../fakes";

test("lists stock by product, colour and size, and adds up each location", async () => {
  const listStock = new ListStockUseCase({
    stockRepository: new InMemoryStockRepository([
      makeStockItem({ productName: "Wool Scarf", size: "One size" }),
      makeStockItem({ size: "XL" }),
      makeStockItem({ size: "S" }),
      makeStockItem({ colour: "Black", size: "XL" }),
    ]),
  });

  const { items, totals } = await listStock.execute();

  expect(
    items.map(({ productName, colour, size }) => [productName, colour, size]),
  ).toEqual([
    ["Classic T-shirt", "Black", "XL"],
    ["Classic T-shirt", "Blue", "S"],
    ["Classic T-shirt", "Blue", "XL"],
    ["Wool Scarf", "Blue", "One size"],
  ]);
  expect(totals).toEqual({ [warehouseId]: 40, [shopId]: 12 });
});
