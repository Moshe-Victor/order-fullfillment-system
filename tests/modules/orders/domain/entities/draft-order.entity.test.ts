import { expect, test } from "vitest";

import { DraftOrder } from "@/modules/orders/domain/entities/draft-order.entity";
import { ValidationError } from "@/shared/domain/errors/domain.errors";

import {
  deliveryInput,
  mediumTshirt,
  orderId,
  shop,
  warehouse,
} from "../../fakes";

const valid = { ...deliveryInput, id: orderId, sendingLocation: warehouse };
const { variantId } = mediumTshirt;

test("creates a draft for delivery that can't be changed", () => {
  const order = DraftOrder.create(valid);

  expect(order).toMatchObject({
    sendingLocationId: warehouse.id,
    address: { postcode: "LS1 1CV" },
    items: [{ variantId, quantity: 2 }],
  });
  expect(Object.isFrozen(order)).toBe(true);
  expect(Object.isFrozen(order.items)).toBe(true);
  expect(Object.isFrozen(order.items[0])).toBe(true);
});

test("a delivery can be sent from a shop", () => {
  expect(
    DraftOrder.create({ ...valid, sendingLocation: shop }).sendingLocationId,
  ).toBe(shop.id);
});

test("a collection has a shop and no address", () => {
  const order = DraftOrder.create({
    ...valid,
    method: "collection",
    sendingLocation: shop,
  });

  expect(order).toMatchObject({ sendingLocationId: shop.id, address: null });
});

test.each([
  ["an invalid id", { id: "1" }],
  ["no customer", { customerId: "" }],
  ["collecting from the warehouse", { method: "collection" as const }],
  [
    "a delivery without an address",
    { address: { ...valid.address, line1: "" } },
  ],
  ["no items", { items: [] }],
  ["an invalid item", { items: [{ variantId: "1", quantity: 1 }] }],
  ["none of an item", { items: [{ variantId, quantity: 0 }] }],
  ["less than none", { items: [{ variantId, quantity: -1 }] }],
  ["half an item", { items: [{ variantId, quantity: 1.5 }] }],
  ["too many of an item", { items: [{ variantId, quantity: 1000 }] }],
  [
    "the same item twice",
    {
      items: [
        { variantId, quantity: 1 },
        { variantId, quantity: 2 },
      ],
    },
  ],
])("rejects %s", (_reason, change) => {
  expect(() => DraftOrder.create({ ...valid, ...change })).toThrow(
    ValidationError,
  );
});
