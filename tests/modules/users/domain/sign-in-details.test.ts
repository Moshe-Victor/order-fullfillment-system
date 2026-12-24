import { expect, test } from "vitest";

import { SignInDetails } from "@/modules/users/domain/sign-in-details";
import { ValidationError } from "@/shared/domain/errors/domain.errors";

const valid = { email: "zoe@example.com", password: "twelve chars" };

test("tidies the email, but keeps the password exactly as typed", () => {
  const details = SignInDetails.create({
    email: " Zoe@Example.com ",
    password: " twelve chars ",
  });

  expect(details).toMatchObject({
    email: "zoe@example.com",
    password: " twelve chars ",
  });
  expect(Object.isFrozen(details)).toBe(true);
});

test("accepts passwords of 12 and 72 letters", () => {
  for (const length of [12, 72]) {
    const password = "a".repeat(length);
    expect(SignInDetails.create({ ...valid, password }).password).toBe(
      password,
    );
  }
});

test.each([
  ["a blank email", { email: " " }],
  ["an email without an @", { email: "zoe.example.com" }],
  ["a short password", { password: "a".repeat(11) }],
  ["a long password", { password: "a".repeat(73) }],
  // Each of these takes 2 bytes, and the sign-in service only reads 72.
  ["a password of 37 accented letters", { password: "é".repeat(37) }],
])("rejects %s", (_reason, change) => {
  expect(() => SignInDetails.create({ ...valid, ...change })).toThrow(
    ValidationError,
  );
});
