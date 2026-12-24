import { expect, test } from "vitest";

import { ConfirmOrderUseCase } from "@/modules/orders/application/use-cases/confirm-order.use-case";
import { CreateOrderUseCase } from "@/modules/orders/application/use-cases/create-order.use-case";
import { EditOrderUseCase } from "@/modules/orders/application/use-cases/edit-order.use-case";
import { GetOrderUseCase } from "@/modules/orders/application/use-cases/get-order.use-case";
import { GetOrderChoicesUseCase } from "@/modules/orders/application/use-cases/get-order-choices.use-case";
import { ListOrdersUseCase } from "@/modules/orders/application/use-cases/list-orders.use-case";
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
} from "../../fakes";

function setUp() {
  const stock = new InMemoryStock();
  const orderRepository = new InMemoryOrderRepository(stock);
  const availableStockReader = stock;

  return {
    stock,
    orderRepository,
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
    confirmed: null,
    available: { [mediumTshirt.variantId]: 10 },
  });

  await confirmOrder.execute(orderId, seen);

  expect(stock.available[mediumTshirt.variantId]).toBe(8);
  expect(await getOrder.execute(orderId)).toMatchObject({
    status: "confirmed",
    confirmed: { by: "Priya Shah" },
    available: null,
    totals: { totalPence: 3195 },
  });
});

test("an order stays a draft when there isn't enough of one item, and nothing is set aside", async () => {
  const { stock, orderRepository, createOrder, confirmOrder } = setUp();
  await createOrder.execute({
    ...deliveryInput,
    items: [...deliveryInput.items, { variantId: belt.variantId, quantity: 3 }],
  });
  stock.available[belt.variantId] = 2;

  await expect(
    confirmOrder.execute(orderId, { version: 1, totalPence: 8745 }),
  ).rejects.toThrow("There isn't enough stock");

  expect(orderRepository.records[0].status).toBe("draft");
  expect(stock.available).toMatchObject({
    [mediumTshirt.variantId]: 10,
    [belt.variantId]: 2,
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
  expect(stock.available[mediumTshirt.variantId]).toBe(10);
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

  expect(stock.available[mediumTshirt.variantId]).toBe(8);
  expect(orderRepository.records[0].version).toBe(2);
});

test("an order that doesn't exist can't be confirmed", async () => {
  await expect(setUp().confirmOrder.execute(orderId, seen)).rejects.toThrow(
    NotFoundError,
  );
});
