import { expect, test } from "vitest";

import { CancelOrderUseCase } from "@/modules/orders/application/use-cases/cancel-order.use-case";
import { ConfirmOrderUseCase } from "@/modules/orders/application/use-cases/confirm-order.use-case";
import { CreateOrderUseCase } from "@/modules/orders/application/use-cases/create-order.use-case";
import { EditOrderUseCase } from "@/modules/orders/application/use-cases/edit-order.use-case";
import { GetOrderUseCase } from "@/modules/orders/application/use-cases/get-order.use-case";
import { GetOrderChoicesUseCase } from "@/modules/orders/application/use-cases/get-order-choices.use-case";
import { ListOrdersUseCase } from "@/modules/orders/application/use-cases/list-orders.use-case";
import { MarkItemsFoundUseCase } from "@/modules/orders/application/use-cases/mark-items-found.use-case";
import { MoveOrderOnUseCase } from "@/modules/orders/application/use-cases/move-order-on.use-case";
import { ReplaceMissingItemsUseCase } from "@/modules/orders/application/use-cases/replace-missing-items.use-case";
import { ReportMissingItemsUseCase } from "@/modules/orders/application/use-cases/report-missing-items.use-case";
import {
  ConflictError,
  NotFoundError,
  ValidationError,
} from "@/shared/domain/errors/domain.errors";

import {
  amelia,
  belt,
  ben,
  deliveryInput,
  InMemoryOrderRepository,
  InMemoryStock,
  mediumTshirt,
  orderChoicesReader,
  orderId,
  shop,
  smallTshirt,
  warehouse,
} from "../../fakes";

function setUp() {
  const stock = new InMemoryStock();
  const orderRepository = new InMemoryOrderRepository(stock);
  const availableStockReader = stock;

  return {
    stock,
    orderRepository,
    cancelOrder: new CancelOrderUseCase({ orderRepository }),
    moveOrderOn: new MoveOrderOnUseCase({ orderRepository }),
    confirmOrder: new ConfirmOrderUseCase({
      orderRepository,
      availableStockReader,
    }),
    createOrder: new CreateOrderUseCase({
      orderRepository,
      orderChoicesReader,
      idGenerator: { generate: () => orderId },
    }),
    editOrder: new EditOrderUseCase({ orderRepository, orderChoicesReader }),
    getOrder: new GetOrderUseCase({ orderRepository, availableStockReader }),
    listOrders: new ListOrdersUseCase({ orderRepository }),
    reportMissing: new ReportMissingItemsUseCase({ orderRepository }),
    markFound: new MarkItemsFoundUseCase({ orderRepository }),
    replaceMissing: new ReplaceMissingItemsUseCase({
      orderRepository,
      availableStockReader,
    }),
  };
}

test("a new order is a draft, with its total and VAT", async () => {
  const { createOrder, getOrder } = setUp();

  await createOrder.execute(deliveryInput);

  expect(await getOrder.execute(orderId)).toMatchObject({
    status: "draft",
    customer: { name: "Amelia Wright" },
    // 2 at £14.00, plus £3.95 delivery.
    totals: {
      itemsPence: 2800,
      deliveryPence: 395,
      totalPence: 3195,
      vatPence: 533,
    },
  });
});

test.each([
  ["no items", { items: [] }],
  ["an unknown location", { sendingLocationId: orderId }],
  ["collecting from the warehouse", { method: "collection" as const }],
])("saves nothing when given %s", async (_reason, change) => {
  const { orderRepository, createOrder } = setUp();

  await expect(
    createOrder.execute({ ...deliveryInput, ...change }),
  ).rejects.toThrow(ValidationError);
  expect(orderRepository.records).toHaveLength(0);
});

test("editing a draft changes its items, method and total", async () => {
  const { createOrder, editOrder, getOrder } = setUp();
  await createOrder.execute(deliveryInput);

  await editOrder.execute(orderId, 1, {
    ...deliveryInput,
    method: "collection",
    sendingLocationId: shop.id,
    items: [
      { variantId: belt.variantId, quantity: 1 },
      { variantId: mediumTshirt.variantId, quantity: 1 },
      { variantId: smallTshirt.variantId, quantity: 1 },
    ],
  });

  const order = await getOrder.execute(orderId);
  expect(order).toMatchObject({
    number: 1001,
    status: "draft",
    address: null,
    totals: { deliveryPence: 0, totalPence: 4650, vatPence: 775 },
  });
  expect(order.lines.map(({ code }) => code)).toEqual([
    "TSH-001-BLU-S",
    "TSH-001-BLU-M",
    "BEL-008-BRN-L",
  ]);
});

test("the second of two people editing the same order can't undo the first one's changes", async () => {
  const { orderRepository, createOrder, editOrder } = setUp();
  await createOrder.execute(deliveryInput);
  const withQuantity = (quantity: number) => ({
    ...deliveryInput,
    items: [{ variantId: mediumTshirt.variantId, quantity }],
  });

  await editOrder.execute(orderId, 1, withQuantity(5));
  await expect(editOrder.execute(orderId, 1, withQuantity(9))).rejects.toThrow(
    ConflictError,
  );

  expect(orderRepository.records[0].lines[0].quantity).toBe(5);
});

test("an order that doesn't exist can't be opened or edited", async () => {
  const { editOrder, getOrder } = setUp();

  await expect(getOrder.execute("not-an-id")).rejects.toThrow(NotFoundError);
  await expect(getOrder.execute(orderId)).rejects.toThrow(NotFoundError);
  await expect(editOrder.execute(orderId, 1, deliveryInput)).rejects.toThrow(
    NotFoundError,
  );
});

test("the list has each order's total and number of items, for everyone or one customer", async () => {
  const { createOrder, listOrders } = setUp();
  await createOrder.execute({
    ...deliveryInput,
    items: [...deliveryInput.items, { variantId: belt.variantId, quantity: 1 }],
  });

  expect(await listOrders.execute()).toMatchObject([
    {
      number: 1001,
      customerName: "Amelia Wright",
      itemCount: 3,
      totalPence: 5045,
    },
  ]);
  expect(await listOrders.execute(amelia.id)).toHaveLength(1);
  expect(await listOrders.execute(ben.id)).toHaveLength(0);
});

test("the order form's choices come in a sensible order", async () => {
  const choices = await new GetOrderChoicesUseCase({
    orderChoicesReader,
  }).execute();

  expect(choices.customers.map(({ name }) => name)).toEqual([
    "Amelia Wright",
    "Ben Carter",
  ]);
  expect(choices.locations.map(({ kind }) => kind)).toEqual([
    "warehouse",
    "shop",
  ]);
  expect(choices.items).toEqual([smallTshirt, mediumTshirt, belt]);
});

// What the screen shows for deliveryInput: 2 T-shirts at £14.00, plus £3.95 delivery.
const seen = { version: 1, totalPence: 3195 };

test("confirming a draft changes its status, sets its stock aside and records who did it", async () => {
  const { stock, createOrder, confirmOrder, getOrder } = setUp();
  await createOrder.execute(deliveryInput);
  expect(await getOrder.execute(orderId)).toMatchObject({
    history: [],
    stock: [{ name: "High Street Shop" }, { name: "Main Warehouse" }],
  });

  await confirmOrder.execute(orderId, seen);

  expect(stock.atWarehouse[mediumTshirt.variantId]).toBe(8);
  expect(await getOrder.execute(orderId)).toMatchObject({
    status: "confirmed",
    history: [{ step: "confirmed", by: "Priya Shah" }],
    stock: null,
    supplyState: "ready",
    totals: { totalPence: 3195 },
  });
});

test("an order stays a draft when there isn't enough of one item, and nothing is set aside", async () => {
  const { stock, orderRepository, createOrder, confirmOrder } = setUp();
  await createOrder.execute({
    ...deliveryInput,
    items: [...deliveryInput.items, { variantId: belt.variantId, quantity: 3 }],
  });
  stock.atWarehouse[belt.variantId] = 1;
  stock.atShop[belt.variantId] = 1;

  await expect(
    confirmOrder.execute(orderId, { version: 1, totalPence: 8745 }),
  ).rejects.toThrow("There isn't enough stock");

  expect(orderRepository.records[0].status).toBe("draft");
  expect(stock.atWarehouse).toMatchObject({
    [mediumTshirt.variantId]: 10,
    [belt.variantId]: 1,
  });
});

test.each([
  ["the order was edited", { ...seen, version: 2 }],
  ["a price changed", { ...seen, totalPence: 3095 }],
])("doesn't confirm when %s since it was opened", async (_reason, stale) => {
  const { stock, orderRepository, createOrder, confirmOrder } = setUp();
  await createOrder.execute(deliveryInput);

  await expect(confirmOrder.execute(orderId, stale)).rejects.toThrow(
    ConflictError,
  );

  expect(orderRepository.records[0].status).toBe("draft");
  expect(stock.atWarehouse[mediumTshirt.variantId]).toBe(10);
});

test("a confirmed order can't be confirmed again or edited", async () => {
  const { stock, orderRepository, createOrder, confirmOrder, editOrder } =
    setUp();
  await createOrder.execute(deliveryInput);
  await confirmOrder.execute(orderId, seen);
  const latest = { ...seen, version: 2 };

  await expect(confirmOrder.execute(orderId, latest)).rejects.toThrow(
    "already been confirmed",
  );
  await expect(editOrder.execute(orderId, 2, deliveryInput)).rejects.toThrow(
    "can't be edited",
  );

  expect(stock.atWarehouse[mediumTshirt.variantId]).toBe(8);
  expect(orderRepository.records[0].version).toBe(2);
});

test("an order that doesn't exist can't be confirmed", async () => {
  await expect(setUp().confirmOrder.execute(orderId, seen)).rejects.toThrow(
    NotFoundError,
  );
});

const collectionInput = {
  ...deliveryInput,
  method: "collection" as const,
  sendingLocationId: shop.id,
};

test.each([
  [
    "delivery",
    deliveryInput,
    3195,
    ["confirmed", "picking", "packed", "dispatched", "delivered"],
  ],
  [
    "collection",
    collectionInput,
    2800,
    ["confirmed", "picking", "packed", "delivered"],
  ],
])(
  "a %s goes through every step, and each one is recorded",
  async (_method, input, totalPence, statuses) => {
    const { createOrder, confirmOrder, moveOrderOn, getOrder } = setUp();
    await createOrder.execute(input);
    await confirmOrder.execute(orderId, { version: 1, totalPence });

    for (let version = 2; version <= statuses.length; version++) {
      await moveOrderOn.execute(orderId, version);
    }

    const order = await getOrder.execute(orderId);
    expect(order.status).toBe("delivered");
    expect(order.history.map(({ step }) => step)).toEqual(statuses);
    await expect(moveOrderOn.execute(orderId, order.version)).rejects.toThrow(
      "no next step",
    );
  },
);

test("two people pressing the same button only move the order one step", async () => {
  const { orderRepository, createOrder, confirmOrder, moveOrderOn } = setUp();
  await createOrder.execute(deliveryInput);
  await confirmOrder.execute(orderId, seen);

  await moveOrderOn.execute(orderId, 2);
  await expect(moveOrderOn.execute(orderId, 2)).rejects.toThrow(ConflictError);

  expect(orderRepository.records[0].status).toBe("picking");
});

test("a draft can't be picked before it's confirmed", async () => {
  const { orderRepository, createOrder, moveOrderOn } = setUp();
  await createOrder.execute(deliveryInput);

  await expect(moveOrderOn.execute(orderId, 1)).rejects.toThrow(ConflictError);
  expect(orderRepository.records[0].status).toBe("draft");
});

test("cancelling frees the stock that was set aside, and only once", async () => {
  const { stock, createOrder, confirmOrder, moveOrderOn, cancelOrder } =
    setUp();
  await createOrder.execute(deliveryInput);
  await confirmOrder.execute(orderId, seen);
  await moveOrderOn.execute(orderId, 2);
  expect(stock.atWarehouse[mediumTshirt.variantId]).toBe(8);

  await cancelOrder.execute(orderId, 3);
  await expect(cancelOrder.execute(orderId, 4)).rejects.toThrow(
    "already been cancelled",
  );

  expect(stock.atWarehouse[mediumTshirt.variantId]).toBe(10);
});

test("cancelling a draft leaves the stock alone, and it can't be confirmed or edited afterwards", async () => {
  const { stock, createOrder, confirmOrder, editOrder, cancelOrder } = setUp();
  await createOrder.execute(deliveryInput);

  await cancelOrder.execute(orderId, 1);

  expect(stock.atWarehouse[mediumTshirt.variantId]).toBe(10);
  await expect(
    confirmOrder.execute(orderId, { ...seen, version: 2 }),
  ).rejects.toThrow("has been cancelled");
  await expect(editOrder.execute(orderId, 2, deliveryInput)).rejects.toThrow(
    "can't be edited",
  );
});

test("an order that moved on since it was opened isn't cancelled", async () => {
  const {
    orderRepository,
    createOrder,
    confirmOrder,
    moveOrderOn,
    cancelOrder,
  } = setUp();
  await createOrder.execute(deliveryInput);
  await confirmOrder.execute(orderId, seen);
  await moveOrderOn.execute(orderId, 2);

  await expect(cancelOrder.execute(orderId, 2)).rejects.toThrow(ConflictError);
  expect(orderRepository.records[0].status).toBe("picking");
});

test("an order that doesn't exist can't be moved on or cancelled", async () => {
  const { moveOrderOn, cancelOrder } = setUp();

  await expect(moveOrderOn.execute(orderId, 1)).rejects.toThrow(NotFoundError);
  await expect(cancelOrder.execute(orderId, 1)).rejects.toThrow(NotFoundError);
});

// Two T-shirts to collect from the shop, which has one of them.
async function confirmWaitingOrder() {
  const app = setUp();
  app.stock.atShop[mediumTshirt.variantId] = 1;
  await app.createOrder.execute(collectionInput);
  await app.confirmOrder.execute(orderId, { version: 1, totalPence: 2800 });

  return app;
}

test("items at another location are set aside there, and the order waits until they arrive", async () => {
  const { stock, orderRepository, moveOrderOn, getOrder, listOrders } =
    await confirmWaitingOrder();

  expect(stock.atShop[mediumTshirt.variantId]).toBe(0);
  expect(stock.atWarehouse[mediumTshirt.variantId]).toBe(9);
  expect(await getOrder.execute(orderId)).toMatchObject({
    status: "confirmed",
    supplyState: "waiting",
  });
  expect(await listOrders.execute()).toMatchObject([
    { supplyState: "waiting" },
  ]);
  await expect(moveOrderOn.execute(orderId, 2)).rejects.toThrow(
    "still waiting for stock",
  );

  orderRepository.arrive(orderId, mediumTshirt.variantId, 1, 1);
  await moveOrderOn.execute(orderId, 3);

  expect(await getOrder.execute(orderId)).toMatchObject({
    status: "picking",
    supplyState: "ready",
  });
});

test("when nothing arrives, the order stops until the manager gets the item from somewhere else", async () => {
  const { stock, orderRepository, moveOrderOn, replaceMissing, getOrder } =
    await confirmWaitingOrder();
  orderRepository.arrive(orderId, mediumTshirt.variantId, 1, 0);

  expect(await getOrder.execute(orderId)).toMatchObject({
    supplyState: "items-missing",
    stock: [{ name: "High Street Shop" }, { name: "Main Warehouse" }],
  });
  await expect(moveOrderOn.execute(orderId, 3)).rejects.toThrow(
    "items are missing",
  );

  await replaceMissing.execute(orderId, 3, [
    { variantId: mediumTshirt.variantId, fromLocationId: warehouse.id },
  ]);

  expect(stock.atWarehouse[mediumTshirt.variantId]).toBe(8);
  expect((await getOrder.execute(orderId)).supplyState).toBe("waiting");
  await expect(
    replaceMissing.execute(orderId, 4, [
      { variantId: mediumTshirt.variantId, fromLocationId: warehouse.id },
    ]),
  ).rejects.toThrow("nothing missing any more");
});

test("staff report an item they can't find, which stops the order until it turns up", async () => {
  const {
    orderRepository,
    createOrder,
    confirmOrder,
    moveOrderOn,
    reportMissing,
    markFound,
    getOrder,
  } = setUp();
  await createOrder.execute(deliveryInput);
  await confirmOrder.execute(orderId, seen);
  await moveOrderOn.execute(orderId, 2);
  const missing = [{ variantId: mediumTshirt.variantId, quantity: 1 }];

  await expect(reportMissing.execute(orderId, 2, missing)).rejects.toThrow(
    ConflictError,
  );
  await reportMissing.execute(orderId, 3, missing);

  expect((await getOrder.execute(orderId)).supplyState).toBe("items-missing");
  await expect(moveOrderOn.execute(orderId, 4)).rejects.toThrow(ConflictError);

  await markFound.execute(orderId, 4);
  await expect(markFound.execute(orderId, 5)).rejects.toThrow(ConflictError);
  await moveOrderOn.execute(orderId, 5);

  expect(orderRepository.records[0].status).toBe("packed");
});
