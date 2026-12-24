import { expect, test } from "vitest";

import { isEmail } from "@/shared/domain/validators/email.validator";

test("accepts an email address", () => {
  expect(isEmail("amelia@example.com")).toBe(true);
});

test.each([
  "",
  "amelia",
  "amelia.example.com",
  "amelia@example",
  "amelia wright@example.com",
  `${"a".repeat(250)}@example.com`,
])("rejects %j", (value) => {
  expect(isEmail(value)).toBe(false);
});
