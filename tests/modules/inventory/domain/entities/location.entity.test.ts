import { expect, test } from "vitest";

import { Location } from "@/modules/inventory/domain/entities/location.entity";
import { ValidationError } from "@/shared/domain/errors/domain.errors";

const valid = {
  id: "10000000-0000-4000-8000-000000000001",
  name: "Main Warehouse",
  kind: "warehouse",
};

test("creates a location that can't be changed, with spaces trimmed off its name", () => {
  const location = Location.create({ ...valid, name: "  Main Warehouse " });

  expect(location).toMatchObject(valid);
  expect(Object.isFrozen(location)).toBe(true);
});

test.each([
  ["an invalid id", { id: "1" }],
  ["a blank name", { name: "   " }],
  ["an unknown kind", { kind: "van" }],
])("rejects %s", (_reason, change) => {
  expect(() => Location.create({ ...valid, ...change })).toThrow(
    ValidationError,
  );
});
