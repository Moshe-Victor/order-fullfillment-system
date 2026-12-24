import { expect, test } from "vitest";

import {
  canReportMissing,
  checkIsSupplied,
  checkReport,
  countAvailable,
  countUnsupplied,
  findReplacementSources,
  findSupplyState,
  type LocationStock,
  planReplacements,
  planSupply,
} from "@/modules/orders/domain/order-supply";
import {
  ConflictError,
  ValidationError,
} from "@/shared/domain/errors/domain.errors";

function location(
  id: string,
  kind: "warehouse" | "shop",
  tshirt: number,
  belt: number,
): LocationStock {
  return { id, name: id, kind, available: { tshirt, belt } };
}

const line = {
  variantId: "tshirt",
  quantity: 3,
  reservedQuantity: 3,
  missingQuantity: 0,
  comingQuantity: 0,
};

test("everything comes from the sending location when it has enough", () => {
  const stock = [
    location("depot", "warehouse", 9, 9),
    location("A", "shop", 3, 1),
  ];

  expect(
    planSupply([{ variantId: "tshirt", quantity: 3 }], "A", stock),
  ).toEqual([{ variantId: "tshirt", fromLocationId: "A", quantity: 3 }]);
});

test("the rest comes from the warehouse, then from the shops by name", () => {
  const stock = [
    location("C", "shop", 9, 0),
    location("B", "shop", 1, 0),
    location("depot", "warehouse", 2, 9),
    location("A", "shop", 1, 0),
  ];

  expect(
    planSupply(
      [
        { variantId: "tshirt", quantity: 5 },
        { variantId: "belt", quantity: 1 },
      ],
      "A",
      stock,
    ),
  ).toEqual([
    { variantId: "tshirt", fromLocationId: "A", quantity: 1 },
    { variantId: "tshirt", fromLocationId: "depot", quantity: 2 },
    { variantId: "tshirt", fromLocationId: "B", quantity: 1 },
    { variantId: "tshirt", fromLocationId: "C", quantity: 1 },
    { variantId: "belt", fromLocationId: "depot", quantity: 1 },
  ]);
  expect(countAvailable("tshirt", stock)).toBe(13);
  expect(countAvailable("unknown", stock)).toBe(0);
});

test.each([
  ["everything is set aside", {}, 0, "ready"],
  [
    "some is on its way",
    { reservedQuantity: 1, comingQuantity: 2 },
    0,
    "waiting",
  ],
  ["fewer arrived than were sent", { reservedQuantity: 2 }, 1, "items-missing"],
  ["staff can't find one", { missingQuantity: 1 }, 1, "items-missing"],
  [
    "one is missing and another is on its way",
    { reservedQuantity: 1, comingQuantity: 1 },
    1,
    "items-missing",
  ],
])("when %s", (_case, change, unsupplied, state) => {
  const changed = { ...line, ...change };

  expect(countUnsupplied(changed)).toBe(unsupplied);
  expect(findSupplyState("confirmed", [line, changed])).toBe(state);
  expect(findSupplyState("picking", [line, changed])).toBe(state);
  // The numbers don't matter once the order has left or been cancelled.
  expect(findSupplyState("cancelled", [changed])).toBe("ready");
  const check = () => checkIsSupplied("confirmed", [changed]);
  if (state === "ready") expect(check).not.toThrow();
  else expect(check).toThrow(ConflictError);
});

test("missing items can only be reported while picking, and only once", () => {
  expect(canReportMissing("picking", [line])).toBe(true);
  expect(canReportMissing("packed", [line])).toBe(false);
  expect(canReportMissing("draft", [line])).toBe(false);
  expect(canReportMissing("picking", [{ ...line, missingQuantity: 1 }])).toBe(
    false,
  );
  // Nothing has arrived yet, so there's nothing to look for.
  expect(
    canReportMissing("confirmed", [
      { ...line, reservedQuantity: 0, comingQuantity: 3 },
    ]),
  ).toBe(false);
});

test.each([
  ["more than are there", "tshirt", 4],
  ["none", "tshirt", 0],
  ["half an item", "tshirt", 0.5],
  ["less than nothing", "tshirt", -1],
  ["an item that isn't in the order", "belt", 1],
])("doesn't accept %s as missing", (_case, variantId, quantity) => {
  expect(() =>
    checkReport("picking", [line], [{ variantId, quantity }]),
  ).toThrow(ValidationError);
});

test("accepts any number up to what should be there", () => {
  for (const quantity of [1, 3]) {
    expect(() =>
      checkReport("picking", [line], [{ variantId: "tshirt", quantity }]),
    ).not.toThrow();
  }
});

const stock = [
  location("depot", "warehouse", 0, 9),
  location("A", "shop", 5, 0),
  location("B", "shop", 1, 0),
];

test("a location that couldn't find the item isn't asked for it again", () => {
  const names = (change: Partial<typeof line>) =>
    findReplacementSources({ ...line, ...change }, "A", stock).map(
      ({ name }) => name,
    );

  expect(names({ missingQuantity: 1 })).toEqual(["B"]);
  expect(names({ reservedQuantity: 2 })).toEqual(["A", "B"]);
});

test("replacements are never more than the order needs or the location has", () => {
  const short = { ...line, reservedQuantity: 1 };
  const from = (fromLocationId: string) =>
    planReplacements([short], "A", stock, [
      { variantId: "tshirt", fromLocationId },
    ]);

  expect(from("A")).toEqual([
    { variantId: "tshirt", fromLocationId: "A", quantity: 2 },
  ]);
  expect(from("B")).toEqual([
    { variantId: "tshirt", fromLocationId: "B", quantity: 1 },
  ]);
  expect(() => from("depot")).toThrow(ConflictError);
  expect(() => planReplacements([short], "A", stock, [])).toThrow(
    ValidationError,
  );
  expect(() =>
    planReplacements([line], "A", stock, [
      { variantId: "tshirt", fromLocationId: "B" },
    ]),
  ).toThrow(ConflictError);
});
