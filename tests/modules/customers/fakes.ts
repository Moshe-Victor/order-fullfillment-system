import type { CustomerRepository } from "@/modules/customers/application/ports/customer.repository";
import { Customer } from "@/modules/customers/domain/entities/customer.entity";

export const noAddress = { line1: "", line2: "", town: "", postcode: "" };

export const customerId = "50000000-0000-4000-8000-000000000001";

// Makes a customer, with anything in `change` replaced.
export function makeCustomer(
  change: Partial<Parameters<typeof Customer.create>[0]> = {},
) {
  return Customer.create({
    id: customerId,
    name: "Amelia Wright",
    email: "amelia@example.com",
    phone: "07700 900101",
    address: {
      line1: "1 Mill Lane",
      line2: "",
      town: "Leeds",
      postcode: "LS1 1CV",
    },
    ...change,
  });
}

// Keeps customers in memory instead of a database.
export class InMemoryCustomerRepository implements CustomerRepository {
  private customers: Customer[];

  constructor(customers: Customer[]) {
    this.customers = customers;
  }

  async findAll() {
    return this.customers;
  }

  async findById(id: string) {
    return this.customers.find((customer) => customer.id === id) ?? null;
  }

  async add(customer: Customer) {
    this.customers = [...this.customers, customer];
  }

  async save(changed: Customer) {
    this.customers = this.customers.map((customer) =>
      customer.id === changed.id ? changed : customer,
    );
  }
}
