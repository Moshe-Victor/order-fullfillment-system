import type { Tables } from "@/infrastructure/supabase/database.types";
import { Customer } from "@/modules/customers/domain/entities/customer.entity";

// Turns a database row into a customer, checking it on the way.
export function toCustomer(row: Tables<"customers">): Customer {
  return Customer.create({
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    address: {
      line1: row.address_line1 ?? "",
      line2: row.address_line2,
      town: row.town ?? "",
      postcode: row.postcode ?? "",
    },
  });
}

export function toCustomerRow(customer: Customer) {
  const { name, email, phone, address } = customer;

  return {
    name,
    email,
    phone,
    address_line1: address?.line1 ?? null,
    address_line2: address?.line2 ?? "",
    town: address?.town ?? null,
    postcode: address?.postcode ?? null,
  };
}
