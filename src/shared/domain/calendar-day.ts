// The business works in UK time, wherever the app runs. In summer, 23:30 UTC is already the next day.
const ukDay = new Intl.DateTimeFormat("en-GB", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  timeZone: "Europe/London",
});

const dayInMilliseconds = 24 * 60 * 60 * 1000;

// Counts whole days since 1 January 1970, so two days can be compared or subtracted.
export function toUkDay(date: Date): number {
  const parts = Object.fromEntries(
    ukDay.formatToParts(date).map(({ type, value }) => [type, Number(value)]),
  );

  return Date.UTC(parts.year, parts.month - 1, parts.day) / dayInMilliseconds;
}
