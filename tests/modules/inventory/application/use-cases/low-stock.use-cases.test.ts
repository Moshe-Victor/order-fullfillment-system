import { expect, test } from "vitest";

import { ListLowStockUseCase } from "@/modules/inventory/application/use-cases/list-low-stock.use-case";
import { SetLowStockLevelUseCase } from "@/modules/inventory/application/use-cases/set-low-stock-level.use-case";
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

const beltId = "30000000-0000-4000-8000-000000000002";

function setUp(...items: Parameters<typeof makeStockItem>[0][]) {
  const stockRepository = new InMemoryStockRepository(items.map(makeStockItem));

  return {
    listLowStock: new ListLowStockUseCase({ stockRepository }),
    setLevel: new SetLowStockLevelUseCase({ stockRepository }),
  };
}

test("an item is low once its available number falls to its level", async () => {
  // The levels are 10 in the warehouse and 3 in the shop.
  const { listLowStock } = setUp(
    { onHand: { [warehouseId]: 11, [shopId]: 4 } },
    {
      variantId: beltId,
      productName: "Plaited Belt",
      onHand: { [warehouseId]: 10, [shopId]: 4 },
      // 4 are there, but only 1 can still be promised.
      reserved: { [warehouseId]: 0, [shopId]: 3 },
      inTransit: { [warehouseId]: 0, [shopId]: 5 },
    },
  );

  expect(await listLowStock.execute()).toMatchObject([
    { variantId: beltId, locationId: shopId, available: 1, inTransit: 5 },
    { variantId: beltId, locationId: warehouseId, available: 10 },
  ]);
});

test("changing the level changes what's on the list", async () => {
  const { listLowStock, setLevel } = setUp({
    onHand: { [warehouseId]: 20, [shopId]: 5 },
  });
  expect(await listLowStock.execute()).toEqual([]);

  await setLevel.execute({ variantId, locationId: shopId, level: 5 });

  expect(await listLowStock.execute()).toMatchObject([
    { locationId: shopId, available: 5, lowStockLevel: 5 },
  ]);
});

test.each([-1, 1.5, 10_001])("refuses a level of %s", async (level) => {
  const { setLevel } = setUp({});

  await expect(
    setLevel.execute({ variantId, locationId: shopId, level }),
  ).rejects.toThrow(ValidationError);
});

test("refuses a level for an item that doesn't exist", async () => {
  const { setLevel } = setUp({});

  await expect(
    setLevel.execute({ variantId: beltId, locationId: shopId, level: 5 }),
  ).rejects.toThrow(NotFoundError);
});
