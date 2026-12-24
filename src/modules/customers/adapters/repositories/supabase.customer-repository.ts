import type { PostgrestError, SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/infrastructure/supabase/database.types";
import {
  toCustomer,
  toCustomerRow,
} from "@/modules/customers/adapters/mappers/customer.mapper";
import type { CustomerRepository } from "@/modules/customers/application/ports/customer.repository";
import type { Customer } from "@/modules/customers/domain/entities/customer.entity";
import { ConflictError } from "@/shared/domain/errors/domain.errors";

const customerColumns =
  "id, name, email, phone, address_line1, address_line2, town, postcode";

// Supabase sends at most 1,000 rows at a time, so a long list is read in pages.
const pageSize = 1000;

// PostgreSQL's code for "this value must be unique, and it's already there".
const alreadyExists = "23505";

function toSaveError(error: PostgrestError): Error {
  return error.code === alreadyExists
    ? new ConflictError("There's already a customer with that email address.")
    : new Error(`Couldn't save the customer: ${error.message}`, {
        cause: error,
      });
}

// Reads customers from Supabase, adds new ones and saves changes to them.
export class SupabaseCustomerRepository implements CustomerRepository {
  private readonly supabase: SupabaseClient<Database>;

  constructor(supabase: SupabaseClient<Database>) {
    this.supabase = supabase;
  }

  async findAll(): Promise<Customer[]> {
    const customers: Customer[] = [];

    for (;;) {
      const { data, error } = await this.supabase
        .from("customers")
        .select(customerColumns)
        .order("id")
        .range(customers.length, customers.length + pageSize - 1);

      if (error) {
        throw new Error(`Couldn't read the customers: ${error.message}`, {
          cause: error,
        });
      }

      customers.push(...data.map(toCustomer));
      if (data.length < pageSize) return customers;
    }
  }

  async findById(id: string): Promise<Customer | null> {
    const { data, error } = await this.supabase
      .from("customers")
      .select(customerColumns)
      .eq("id", id)
      .maybeSingle();

    if (error) {
      throw new Error(`Couldn't read the customer: ${error.message}`, {
        cause: error,
      });
    }

    return data && toCustomer(data);
  }

  async add(customer: Customer): Promise<void> {
    const { error } = await this.supabase
      .from("customers")
      .insert({ id: customer.id, ...toCustomerRow(customer) });

    if (error) throw toSaveError(error);
  }

  async save(customer: Customer): Promise<void> {
    const { data, error } = await this.supabase
      .from("customers")
      .update(toCustomerRow(customer))
      .eq("id", customer.id)
      .select("id");

    if (error) throw toSaveError(error);
    // The database's rules skip the change, without an error, for anyone who isn't allowed.
    if (data.length === 0) {
      throw new Error(
        "Couldn't save the customer: the database didn't allow it.",
      );
    }
  }
}
