import { expect, test } from "vitest";

import { AddCustomerUseCase } from "@/modules/customers/application/use-cases/add-customer.use-case";
import { EditCustomerUseCase } from "@/modules/customers/application/use-cases/edit-customer.use-case";
import { GetCustomerUseCase } from "@/modules/customers/application/use-cases/get-customer.use-case";
import { ListCustomersUseCase } from "@/modules/customers/application/use-cases/list-customers.use-case";
import {
  NotFoundError,
  ValidationError,
} from "@/shared/domain/errors/domain.errors";

import {
  customerId,
  InMemoryCustomerRepository,
  makeCustomer,
  noAddress,
} from "../../fakes";

const newId = "50000000-0000-4000-8000-000000000002";
const details = {
  name: "Ben Carter",
  email: "ben@example.com",
  phone: "",
  address: noAddress,
};

test("lists customers in name order, with gaps for a missing address", async () => {
  const customerRepository = new InMemoryCustomerRepository([
    makeCustomer({ id: newId, name: "Zara Hussain", address: noAddress }),
    makeCustomer(),
  ]);

  const list = await new ListCustomersUseCase({ customerRepository }).execute();

  expect(list.map(({ name, town }) => [name, town])).toEqual([
    ["Amelia Wright", "Leeds"],
    ["Zara Hussain", ""],
  ]);
});

test("adds a customer with a new id", async () => {
  const customerRepository = new InMemoryCustomerRepository([]);
  const addCustomer = new AddCustomerUseCase({
    customerRepository,
    idGenerator: { generate: () => newId },
  });

  await addCustomer.execute(details);
  expect(await customerRepository.findById(newId)).toMatchObject({
    name: "Ben Carter",
  });

  await expect(addCustomer.execute({ ...details, email: "" })).rejects.toThrow(
    ValidationError,
  );
  expect(await customerRepository.findAll()).toHaveLength(1);
});

test("edits a customer, but not one that doesn't exist", async () => {
  const customerRepository = new InMemoryCustomerRepository([makeCustomer()]);
  const editCustomer = new EditCustomerUseCase({ customerRepository });

  await editCustomer.execute(customerId, details);
  expect(await customerRepository.findById(customerId)).toMatchObject({
    name: "Ben Carter",
    address: null,
  });

  await expect(editCustomer.execute(newId, details)).rejects.toThrow(
    NotFoundError,
  );
});

test.each(["not-an-id", newId])(
  "says so when there's no customer %s",
  async (id) => {
    const customerRepository = new InMemoryCustomerRepository([makeCustomer()]);

    await expect(
      new GetCustomerUseCase({ customerRepository }).execute(id),
    ).rejects.toThrow(NotFoundError);
  },
);
