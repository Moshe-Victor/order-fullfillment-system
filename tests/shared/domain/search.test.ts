import { expect, test } from "vitest";

import { searchByWords } from "@/shared/domain/search";

const items = ["T-shirt Blue M", "Linen Shirt White L"];

test.each([
  ["", items],
  ["tshirt", ["T-shirt Blue M"]],
  ["m", ["T-shirt Blue M"]],
  ["whi lin", ["Linen Shirt White L"]],
  ["blue linen", []],
])('searching for "%s" finds %j', (search, found) => {
  expect(searchByWords(items, search, (item) => [item])).toEqual(found);
});
