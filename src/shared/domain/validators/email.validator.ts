const longestEmail = 254;
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Checks that a value looks like an email address. It can't tell whether the address exists.
export function isEmail(value: string): boolean {
  return emailPattern.test(value) && value.length <= longestEmail;
}
