import { expect, test } from "vitest";

import { User } from "@/modules/users/domain/entities/user.entity";
import type { Area } from "@/modules/users/domain/roles";
import { ValidationError } from "@/shared/domain/errors/domain.errors";

const valid = {
  id: "20000000-0000-4000-8000-000000000001",
  name: "Priya Shah",
  roles: ["sales"],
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
  ["no roles", { roles: [] }],
  ["an unknown role", { roles: ["sales", "owner"] }],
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
