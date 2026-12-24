// Money is kept as whole pence, because sums with decimals can lose a penny. £14.50 is 1450.

const pounds = new Intl.NumberFormat("en-GB", {
  style: "currency",
  currency: "GBP",
});

// Turns 1450 into "£14.50".
export function formatPence(pence: number): string {
  return pounds.format(pence / 100);
}

const amountPattern = /^£?\s*(\d+|\d{1,3}(?:,\d{3})+)(?:\.(\d{1,2}))?$/;

// Turns what someone typed, such as "14.5" or "£1,400", into pence. Gives null if it isn't an amount.
export function parsePounds(text: string): number | null {
  const match = amountPattern.exec(text.trim());
  if (!match) return null;

  const [, wholePounds, pence = ""] = match;

  return Number(wholePounds.replaceAll(",", "") + pence.padEnd(2, "0"));
}
