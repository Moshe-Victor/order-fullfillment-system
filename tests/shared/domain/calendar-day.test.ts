import { expect, test } from "vitest";

import { toUkDay } from "@/shared/domain/calendar-day";

const day = (time: string) => toUkDay(new Date(time));

test("a day runs from midnight to midnight in the UK", () => {
  expect(day("2026-12-24T00:00:00Z")).toBe(day("2026-12-24T23:59:59Z"));
  expect(day("2026-12-25T00:00:00Z")).toBe(day("2026-12-24T23:59:59Z") + 1);
});

test("in summer, the day starts an hour before midnight UTC", () => {
  expect(day("2026-07-01T23:00:00Z")).toBe(day("2026-07-02T12:00:00Z"));
  expect(day("2026-07-01T22:59:59Z")).toBe(day("2026-07-02T12:00:00Z") - 1);
});

test("days are still one apart when the clocks change", () => {
  expect(day("2026-03-30T12:00:00Z") - day("2026-03-28T12:00:00Z")).toBe(2);
  expect(day("2026-10-26T12:00:00Z") - day("2026-10-24T12:00:00Z")).toBe(2);
});
