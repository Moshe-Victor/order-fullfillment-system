import { expect, test } from "vitest";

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
  mediumTshirt,
  orderChoicesReader,
  orderId,
  shop,
  smallTshirt,
} from "../../fakes";

function setUp() {
  const orderRepository = new InMemoryOrderRepository();

  return {
    orderRepository,
    createOrder: new CreateOrderUseCase({
      orderRepository,
      orderChoicesReader,
      idGenerator: { generate: () => orderId },
    }),
    editOrder: new EditOrderUseCase({ orderRepository, orderChoicesReader }),
    getOrder: new GetOrderUseCase({ orderRepository }),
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
