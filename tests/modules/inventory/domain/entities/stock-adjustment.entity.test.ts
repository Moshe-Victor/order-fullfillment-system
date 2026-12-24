import { expect, test } from "vitest";

import { StockAdjustment } from "@/modules/inventory/domain/entities/stock-adjustment.entity";
import { ValidationError } from "@/shared/domain/errors/domain.errors";

import { shopId, variantId } from "../../fakes";

const valid = {
  variantId,
  locationId: shopId,
  quantity: -2,
  reason: "damaged",
  note: "",
};

test.each([
  ["sold-in-shop", -1],
  ["damaged", -10_000],
  ["stock-arrived", 10_000],
  ["miscounted", 3],
  ["miscounted", -3],
])('accepts "%s" with a change of %d', (reason, quantity) => {
  expect(
    StockAdjustment.create({ ...valid, reason, quantity, note: " Torn " }),
  ).toMatchObject({ reason, quantity, note: "Torn" });
});

test.each([
  ["no change", { quantity: 0 }],
  ["part of an item", { quantity: -1.5 }],
  ["a number that isn't one", { quantity: Number.NaN }],
  ["more than 10,000", { quantity: -10_001 }],
  ["no reason", { reason: "" }],
  ["an unknown reason", { reason: "stolen" }],
  ["a reason nobody can choose", { reason: "starting-stock", quantity: 2 }],
  ["adding damaged items", { reason: "damaged", quantity: 2 }],
  ["adding shop sales", { reason: "sold-in-shop", quantity: 2 }],
  ["taking off new arrivals", { reason: "stock-arrived", quantity: -2 }],
  ["a very long note", { note: "a".repeat(201) }],
  ["an invalid location", { locationId: "1" }],
  ["an invalid variant", { variantId: "1" }],
])("rejects %s", (_name, change) => {
  expect(() => StockAdjustment.create({ ...valid, ...change })).toThrow(
    ValidationError,
  );
});
