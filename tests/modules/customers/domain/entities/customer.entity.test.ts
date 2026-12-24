import { expect, test } from "vitest";

import { ValidationError } from "@/shared/domain/errors/domain.errors";

import { makeCustomer, noAddress } from "../../fakes";

test("creates a customer that can't be changed, with their details tidied", () => {
  const customer = makeCustomer({
    name: " Amelia Wright ",
    email: " Amelia@Example.com ",
  });

  expect(customer).toMatchObject({
    name: "Amelia Wright",
    email: "amelia@example.com",
  });
  expect(Object.isFrozen(customer)).toBe(true);
});

test("the phone and address can be left out", () => {
  expect(makeCustomer({ phone: "", address: noAddress })).toMatchObject({
    phone: "",
    address: null,
  });
});

test.each([
  ["an invalid id", { id: "1" }],
  ["a blank name", { name: " " }],
  ["a very long name", { name: "a".repeat(101) }],
  ["a blank email", { email: "" }],
  ["an email without an @", { email: "amelia.example.com" }],
  ["letters in the phone number", { phone: "call me maybe" }],
  ["half an address", { address: { ...noAddress, town: "Leeds" } }],
])("rejects %s", (_reason, change) => {
  expect(() => makeCustomer(change)).toThrow(ValidationError);
});
