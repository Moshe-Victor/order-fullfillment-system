import { expect, test } from "vitest";

import { Address, formatAddress } from "@/shared/domain/address";
import { ValidationError } from "@/shared/domain/errors/domain.errors";

const valid = {
  line1: "12 Mill Lane",
  line2: "",
  town: "Leeds",
  postcode: "LS1 4CV",
};
const empty = { line1: "", line2: " ", town: "", postcode: "" };

test("tidies spaces and the postcode", () => {
  const address = Address.create({
    ...valid,
    town: " Leeds ",
    postcode: "ls14cv",
  });

  expect(address).toMatchObject(valid);
  expect(Object.isFrozen(address)).toBe(true);
});

test.each(["M1 1AE", "B33 8TH", "CR2 6XH", "DN55 1PT", "W1A 0AX", "EC1A 1BB"])(
  "accepts the postcode %s",
  (postcode) => {
    expect(Address.create({ ...valid, postcode }).postcode).toBe(postcode);
  },
);

test.each([
  ["no first line", { line1: " " }],
  ["no town", { town: "" }],
  ["no postcode", { postcode: "" }],
  ["a postcode from another country", { postcode: "90210" }],
  ["a very long line", { line2: "a".repeat(101) }],
])("rejects %s", (_reason, change) => {
  expect(() => Address.create({ ...valid, ...change })).toThrow(
    ValidationError,
  );
});

test("an optional address is all or nothing", () => {
  expect(Address.createOptional(empty)).toBeNull();
  expect(Address.createOptional(valid)).toMatchObject(valid);
  expect(() => Address.createOptional({ ...empty, town: "Leeds" })).toThrow(
    ValidationError,
  );
});

test("goes on one line without gaps", () => {
  expect(formatAddress(valid)).toBe("12 Mill Lane, Leeds, LS1 4CV");
});
