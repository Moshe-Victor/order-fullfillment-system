import type { Customer } from "@/modules/customers/domain/entities/customer.entity";

// What the use cases need from wherever customers are stored.
export interface CustomerRepository {
  findAll(): Promise<Customer[]>;
  findById(id: string): Promise<Customer | null>;
  // Both throw a ConflictError if another customer has the same email.
  add(customer: Customer): Promise<void>;
  save(customer: Customer): Promise<void>;
}
