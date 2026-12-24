const dateAndTime = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Europe/London",
});

// Turns a date into UK time, such as "24 Dec 2026, 14:05".
export function formatDateAndTime(date: Date): string {
  return dateAndTime.format(date);
}
