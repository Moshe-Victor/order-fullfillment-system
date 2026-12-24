import { expect, test } from "vitest";

import { AdjustStockUseCase } from "@/modules/inventory/application/use-cases/adjust-stock.use-case";
import {
  NotFoundError,
  ValidationError,
} from "@/shared/domain/errors/domain.errors";

import {
  InMemoryStockRepository,
  makeStockItem,
  shopId,
  variantId,
  warehouseId,
} from "../../fakes";

function setUp(item = makeStockItem()) {
  const stockRepository = new InMemoryStockRepository([item]);

  return {
    stockRepository,
    adjustStock: new AdjustStockUseCase({ stockRepository }),
  };
}

const twoDamaged = {
  variantId,
  locationId: warehouseId,
  quantity: -2,
  reason: "damaged",
  note: "Torn sleeves",
};

test("changes that location's number only, and records why", async () => {
  const { stockRepository, adjustStock } = setUp();

  expect(await adjustStock.execute(twoDamaged)).toBe(8);

  expect(await stockRepository.findItem(variantId)).toMatchObject({
    onHand: { [warehouseId]: 8, [shopId]: 3 },
  });
  expect(stockRepository.history).toMatchObject([
    {
      locationId: warehouseId,
      quantity: -2,
      onHandAfter: 8,
      reason: "damaged",
      note: "Torn sleeves",
    },
  ]);
});

test.each([
  ["there aren't enough", { locationId: shopId, quantity: -4 }],
  ["the reason doesn't fit", { quantity: 2 }],
])("changes nothing when %s", async (_name, change) => {
  const { stockRepository, adjustStock } = setUp();

  await expect(
    adjustStock.execute({ ...twoDamaged, ...change }),
  ).rejects.toThrow(ValidationError);
  expect(await stockRepository.findItem(variantId)).toEqual(makeStockItem());
  expect(stockRepository.history).toEqual([]);
});

test("stock set aside for orders can't be taken off", async () => {
  // 10 are there, and 9 of them are promised.
  const item = makeStockItem({ reserved: { [warehouseId]: 9, [shopId]: 0 } });
  const { stockRepository, adjustStock } = setUp(item);

  await expect(adjustStock.execute(twoDamaged)).rejects.toThrow(
    "There are 10 there, but 9 of them are set aside for orders or transfers.",
  );
  expect(await stockRepository.findItem(variantId)).toEqual(item);
});

test("says so when the item doesn't exist", async () => {
  const { adjustStock } = setUp();

  await expect(
    adjustStock.execute({
      ...twoDamaged,
      variantId: "30000000-0000-4000-8000-999999999999",
    }),
  ).rejects.toThrow(NotFoundError);
});
