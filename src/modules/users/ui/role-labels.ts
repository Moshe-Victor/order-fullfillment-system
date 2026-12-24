import type { Role } from "@/modules/users/domain/roles";

// What people see for each role.
export const roleLabels: Record<Role, string> = {
  sales: "Sales staff",
  fulfilment: "Warehouse and shop staff",
  manager: "Manager",
  admin: "Admin",
};

// What each role is for, in the words an admin sees when choosing.
export const roleDescriptions: Record<Role, string> = {
  sales: "Adds customers, and creates and confirms orders.",
  fulfilment:
    "Picks, packs and sends orders, and moves stock, at one location.",
  manager:
    "Does everything sales, warehouse and shop staff do, in every location. Also changes prices, adjusts stock, cancels orders and sees the dashboard.",
  admin: "Adds users and sets their roles.",
};
