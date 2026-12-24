import { expect, test } from "vitest";

import { User } from "@/modules/users/domain/entities/user.entity";
import type { Area } from "@/modules/users/domain/roles";
import { ValidationError } from "@/shared/domain/errors/domain.errors";

const valid = {
  id: "20000000-0000-4000-8000-000000000001",
  name: "Priya Shah",
  roles: ["sales"],
  locationId: "10000000-0000-4000-8000-000000000001",
};

const allAreas: Area[] = [
  "dashboard",
  "orders",
  "products",
  "customers",
  "stock",
  "transfers",
  "users",
];

function areasFor(...roles: string[]) {
  const user = User.create({ ...valid, roles });

  return allAreas.filter((area) => user.canOpen(area));
}

test("creates a user that can't be changed, with spaces trimmed off their name", () => {
  const user = User.create({ ...valid, name: " Priya Shah  " });

  expect(user).toMatchObject(valid);
  expect(Object.isFrozen(user)).toBe(true);
  expect(Object.isFrozen(user.roles)).toBe(true);
});

test.each([
  ["an invalid id", { id: "1" }],
  ["a blank name", { name: "   " }],
  ["a very long name", { name: "a".repeat(101) }],
  ["no roles", { roles: [] }],
  ["an unknown role", { roles: ["sales", "owner"] }],
  ["shop staff with no location", { roles: ["fulfilment"], locationId: null }],
])("rejects %s", (_reason, change) => {
  expect(() => User.create({ ...valid, ...change })).toThrow(ValidationError);
});

test.each([
  ["sales", ["orders", "products", "customers", "stock"]],
  ["fulfilment", ["orders", "products", "stock", "transfers"]],
  [
    "manager",
    ["dashboard", "orders", "products", "customers", "stock", "transfers"],
  ],
  ["admin", ["products", "stock", "users"]],
])("the %s role opens only its own pages", (role, areas) => {
  expect(areasFor(role)).toEqual(areas);
});

test("someone with two roles can open the pages of both", () => {
  expect(areasFor("sales", "admin")).toEqual([
    "orders",
    "products",
    "customers",
    "stock",
    "users",
  ]);
});

test.each([
  ["sales", false],
  ["fulfilment", false],
  ["manager", true],
  ["admin", false],
])("whether the %s role can change prices: %s", (role, allowed) => {
  const user = User.create({ ...valid, roles: [role] });

  expect(user.can("change-prices")).toBe(allowed);
});

test.each([
  ["sales", true],
  ["fulfilment", false],
  ["manager", true],
  ["admin", false],
])("whether the %s role can create and edit orders: %s", (role, allowed) => {
  const user = User.create({ ...valid, roles: [role] });

  expect(user.can("edit-orders")).toBe(allowed);
});

test.each([
  ["sales", false, false],
  ["fulfilment", true, false],
  ["manager", true, true],
  ["admin", false, false],
])(
  "whether the %s role can pack orders and move stock where they work: %s, and elsewhere: %s",
  (role, here, elsewhere) => {
    const user = User.create({ ...valid, roles: [role] });

    expect(user.canFulfilAt(valid.locationId)).toBe(here);
    expect(user.canFulfilAt("10000000-0000-4000-8000-000000000002")).toBe(
      elsewhere,
    );
    expect(user.canTransferAt(valid.locationId)).toBe(here);
    expect(user.canTransferAt("10000000-0000-4000-8000-000000000002")).toBe(
      elsewhere,
    );
  },
);

test("only a manager can cancel orders", () => {
  const rolesThatCan = ["sales", "fulfilment", "manager", "admin"].filter(
    (role) => User.create({ ...valid, roles: [role] }).can("cancel-orders"),
  );

  expect(rolesThatCan).toEqual(["manager"]);
});
