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

function setUp() {
  const stockRepository = new InMemoryStockRepository([makeStockItem()]);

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

  const level = await adjustStock.execute(twoDamaged);

  expect(level.onHand).toBe(8);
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

test("says so when the item doesn't exist", async () => {
  const { adjustStock } = setUp();

  await expect(
    adjustStock.execute({
      ...twoDamaged,
      variantId: "30000000-0000-4000-8000-999999999999",
    }),
  ).rejects.toThrow(NotFoundError);
});
