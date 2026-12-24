import { expect, test } from "vitest";

import { AdjustStockUseCase } from "@/modules/inventory/application/use-cases/adjust-stock.use-case";
import { GetStockItemUseCase } from "@/modules/inventory/application/use-cases/get-stock-item.use-case";
import { NotFoundError } from "@/shared/domain/errors/domain.errors";

import {
  InMemoryStockRepository,
  makeStockItem,
  shopId,
  variantId,
} from "../../fakes";

test("gives an item's stock and its history, newest first", async () => {
  const stockRepository = new InMemoryStockRepository([makeStockItem()]);
  const adjustStock = new AdjustStockUseCase({ stockRepository });
  const change = { variantId, locationId: shopId, note: "" };
  await adjustStock.execute({
    ...change,
    quantity: 5,
    reason: "stock-arrived",
  });
  await adjustStock.execute({
    ...change,
    quantity: -1,
    reason: "sold-in-shop",
  });

  const { item, history } = await new GetStockItemUseCase({
    stockRepository,
  }).execute(variantId);

  expect(item.onHand[shopId]).toBe(7);
  expect(
    history.map(({ quantity, onHandAfter }) => [quantity, onHandAfter]),
  ).toEqual([
    [-1, 7],
    [5, 8],
  ]);
});

test.each(["not-an-id", "30000000-0000-4000-8000-999999999999"])(
  "says an item doesn't exist for the id %s",
  async (id) => {
    const getItem = new GetStockItemUseCase({
      stockRepository: new InMemoryStockRepository([makeStockItem()]),
    });

    await expect(getItem.execute(id)).rejects.toThrow(NotFoundError);
  },
);
