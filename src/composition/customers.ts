import "server-only";

import { CryptoIdGenerator } from "@/infrastructure/ids/crypto.id-generator";
import { createSupabaseServerClient } from "@/infrastructure/supabase/server-client";
import { SupabaseCustomerRepository } from "@/modules/customers/adapters/repositories/supabase.customer-repository";
import { AddCustomerUseCase } from "@/modules/customers/application/use-cases/add-customer.use-case";
import { EditCustomerUseCase } from "@/modules/customers/application/use-cases/edit-customer.use-case";
import { GetCustomerUseCase } from "@/modules/customers/application/use-cases/get-customer.use-case";
import { ListCustomersUseCase } from "@/modules/customers/application/use-cases/list-customers.use-case";

async function createDependencies() {
  const supabase = await createSupabaseServerClient();

  return { customerRepository: new SupabaseCustomerRepository(supabase) };
}

export async function createListCustomersUseCase() {
  return new ListCustomersUseCase(await createDependencies());
}

export async function createGetCustomerUseCase() {
  return new GetCustomerUseCase(await createDependencies());
}

export async function createAddCustomerUseCase() {
  return new AddCustomerUseCase({
    ...(await createDependencies()),
    idGenerator: new CryptoIdGenerator(),
  });
}

export async function createEditCustomerUseCase() {
  return new EditCustomerUseCase(await createDependencies());
}
