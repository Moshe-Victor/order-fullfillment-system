import { expect, test } from "vitest";

import { GetOrderOverviewUseCase } from "@/modules/orders/application/use-cases/get-order-overview.use-case";
import { ListOrdersUseCase } from "@/modules/orders/application/use-cases/list-orders.use-case";
import { DraftOrder } from "@/modules/orders/domain/entities/draft-order.entity";

import {
  deliveryInput,
  InMemoryOrderRepository,
  InMemoryStock,
  mediumTshirt,
  warehouse,
} from "../../fakes";

const { variantId } = mediumTshirt;

function idOf(number: number) {
  return `60000000-0000-4000-8000-00000000${number}`;
}

// Orders 1001 to 1005 for 2 T-shirts each. The warehouse only has enough for the first two.
async function setUp() {
  const stock = new InMemoryStock();
  stock.atWarehouse[variantId] = 4;
  const orderRepository = new InMemoryOrderRepository(stock);

  for (const number of [1001, 1002, 1003, 1004, 1005]) {
    await orderRepository.add(
      DraftOrder.create({
        ...deliveryInput,
        id: idOf(number),
        sendingLocation: warehouse,
      }),
    );
  }

  return {
    orderRepository,
    listOrders: new ListOrdersUseCase({ orderRepository }),
    getOverview: new GetOrderOverviewUseCase({
      orderRepository,
      // The fake confirms orders at 12:30 on this day.
      clock: { now: () => new Date("2026-12-24T18:00:00Z") },
    }),
  };
}

test("lists held-up orders, with the ones missing items first", async () => {
  const { orderRepository, getOverview } = await setUp();
  for (const number of [1001, 1002, 1003, 1004]) {
    await orderRepository.confirm(idOf(number), 1);
  }
  // 1 of the 2 T-shirts for order 1004 never arrived.
  orderRepository.arrive(idOf(1004), variantId, 2, 1);

  const { heldUp, countsByStatus } = await getOverview.execute();

  expect(
    heldUp.map(({ number, supplyState }) => [number, supplyState]),
  ).toEqual([
    [1004, "items-missing"],
    [1003, "waiting"],
  ]);
  expect(countsByStatus).toMatchObject({ draft: 1, confirmed: 4 });
});

test("adds up the same totals that the order list shows, without cancelled orders", async () => {
  const { orderRepository, listOrders, getOverview } = await setUp();
  for (const number of [1001, 1002, 1003]) {
    await orderRepository.confirm(idOf(number), 1);
  }
  await orderRepository.changeStatus(idOf(1001), 2, "cancelled");

  const { confirmedToday, confirmedInLastSevenDays } =
    await getOverview.execute();
  const [, second, third] = await listOrders.execute();

  // Each is 2 T-shirts at £14, and £3.95 for delivery.
  expect(confirmedToday).toEqual({ orderCount: 2, totalPence: 2 * 3195 });
  expect(confirmedToday.totalPence).toBe(second.totalPence + third.totalPence);
  expect(confirmedInLastSevenDays).toEqual(confirmedToday);
});
