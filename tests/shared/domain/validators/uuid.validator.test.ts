import { expect, test } from "vitest";

import { isUuid } from "@/shared/domain/validators/uuid.validator";

test("accepts a UUID", () => {
  expect(isUuid("10000000-0000-4000-8000-000000000001")).toBe(true);
});

test.each([
  "",
  "warehouse",
  "10000000000040008000000000000001",
  " 10000000-0000-4000-8000-000000000001",
])("rejects %j", (value) => {
  expect(isUuid(value)).toBe(false);
});
