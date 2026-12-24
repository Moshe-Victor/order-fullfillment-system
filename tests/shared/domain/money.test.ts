import { expect, test } from "vitest";

import { formatPence, parsePounds } from "@/shared/domain/money";

test.each([
  [1, "£0.01"],
  [1450, "£14.50"],
  [140000, "£1,400.00"],
])("shows %i pence as %s", (pence, text) => {
  expect(formatPence(pence)).toBe(text);
});

test.each([
  ["14", 1400],
  ["14.5", 1450],
  [" £14.50 ", 1450],
  ["1,400.00", 140000],
  ["0.07", 7],
  // 19.99 * 100 is 1998.9999999999998 in JavaScript, so this checks no penny is lost.
  ["19.99", 1999],
])('reads "%s" as %i pence', (text, pence) => {
  expect(parsePounds(text)).toBe(pence);
});

test.each(["", "free", "-5", "14.505", "14,50", "1.2.3", "£"])(
  'does not accept "%s"',
  (text) => {
    expect(parsePounds(text)).toBeNull();
  },
);
