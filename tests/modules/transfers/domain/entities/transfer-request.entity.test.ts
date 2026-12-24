import { expect, test } from "vitest";

import { TransferRequest } from "@/modules/transfers/domain/entities/transfer-request.entity";
import {
  ConflictError,
  ValidationError,
} from "@/shared/domain/errors/domain.errors";

import { tshirt, transferId, transferInput, warehouse } from "../../fakes";

const valid = { ...transferInput, id: transferId };
const { variantId } = tshirt;

test("keeps what was asked for, and can't be changed", () => {
  const request = TransferRequest.create(valid);

  expect(request).toMatchObject(valid);
  expect(Object.isFrozen(request)).toBe(true);
  expect(Object.isFrozen(request.items[0])).toBe(true);
});

test.each([
  ["an invalid id", { id: "1" }],
  ["no location to leave from", { fromLocationId: "" }],
  ["no location to go to", { toLocationId: "" }],
  ["the same location twice", { toLocationId: warehouse.id }],
  ["no reason", { reason: "" }],
  ["an unknown reason", { reason: "just-because" }],
  ["no items", { items: [] }],
  ["an invalid item", { items: [{ variantId: "1", quantity: 1 }] }],
  ["none of an item", { items: [{ variantId, quantity: 0 }] }],
  ["part of an item", { items: [{ variantId, quantity: 1.5 }] }],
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
  expect(() => TransferRequest.create({ ...valid, ...change })).toThrow(
    ValidationError,
  );
});

test("the location has to have enough of everything", () => {
  const request = TransferRequest.create(valid);

  expect(() => request.checkEnough({ [variantId]: 5 })).not.toThrow();
  expect(() => request.checkEnough({ [variantId]: 4 })).toThrow(ConflictError);
  expect(() => request.checkEnough({})).toThrow(ConflictError);
});
