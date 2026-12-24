export const roles = ["sales", "fulfilment", "manager", "admin"] as const;

export type Role = (typeof roles)[number];

// The parts of the app that a role can open. Each one is an item in the menu.
export type Area =
  | "dashboard"
  | "orders"
  | "products"
  | "customers"
  | "stock"
  | "transfers"
  | "users";

// From "Who can do what" in the plan. "fulfilment" means warehouse and shop staff.
export const areasByRole: Record<Role, readonly Area[]> = {
  sales: ["orders", "products", "customers", "stock"],
  fulfilment: ["orders", "products", "stock", "transfers"],
  manager: [
    "dashboard",
    "orders",
    "products",
    "customers",
    "stock",
    "transfers",
  ],
  admin: ["products", "stock", "users"],
};

// Things only some roles can do on a page that others can also open.
// "fulfil-orders" means picking to delivered, and "transfer-stock" means requesting, sending and
// receiving it. See also `canFulfilAt` and `canTransferAt` in user.entity.ts.
export type Action =
  | "add-products"
  | "change-prices"
  | "adjust-stock"
  | "edit-orders"
  | "fulfil-orders"
  | "cancel-orders"
  | "replace-missing-items"
  | "transfer-stock"
  | "check-missing-items";

export const actionsByRole: Record<Role, readonly Action[]> = {
  sales: ["edit-orders"],
  fulfilment: ["fulfil-orders", "transfer-stock"],
  manager: [
    "add-products",
    "change-prices",
    "adjust-stock",
    "edit-orders",
    "fulfil-orders",
    "cancel-orders",
    "replace-missing-items",
    "transfer-stock",
    "check-missing-items",
  ],
  admin: [],
};

export function isRole(value: string): value is Role {
  return roles.some((role) => role === value);
}
