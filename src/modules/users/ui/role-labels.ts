import type { Role } from "@/modules/users/domain/roles";

// What people see for each role.
export const roleLabels: Record<Role, string> = {
  sales: "Sales staff",
  fulfilment: "Warehouse and shop staff",
  manager: "Manager",
  admin: "Admin",
};
