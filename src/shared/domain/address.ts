import { ValidationError } from "@/shared/domain/errors/domain.errors";

const longestLine = 100;
// The shape of a UK postcode, without its space: "LS1 4CV" is LS1, then 4CV.
const postcodePattern = /^[A-Z]{1,2}\d[A-Z\d]?\d[A-Z]{2}$/;

export interface AddressInput {
  line1: string;
  line2: string;
  town: string;
  postcode: string;
}

// A UK address. `create()` is the only way to make one, so every address is complete.
export class Address {
  readonly line1: string;
  // Empty when it isn't needed.
  readonly line2: string;
  readonly town: string;
  // In capitals with one space, such as "LS1 4CV".
  readonly postcode: string;

  private constructor({ line1, line2, town, postcode }: AddressInput) {
    this.line1 = line1;
    this.line2 = line2;
    this.town = town;
    this.postcode = postcode;

    Object.freeze(this);
  }

  static create(input: AddressInput): Address {
    const line1 = input.line1.trim();
    const line2 = input.line2.trim();
    const town = input.town.trim();
    const postcode = input.postcode.replaceAll(/\s/g, "").toUpperCase();

    if (!line1) {
      throw new ValidationError("Enter the first line of the address.");
    }
    if (!town) {
      throw new ValidationError("Enter the town or city.");
    }
    if ([line1, line2, town].some(({ length }) => length > longestLine)) {
      throw new ValidationError(
        `Keep each line of the address to ${longestLine} letters or fewer.`,
      );
    }
    if (!postcodePattern.test(postcode)) {
      throw new ValidationError("Enter a UK postcode, such as LS1 4CV.");
    }

    return new Address({
      line1,
      line2,
      town,
      postcode: `${postcode.slice(0, -3)} ${postcode.slice(-3)}`,
    });
  }

  // Gives null when every box was left empty.
  static createOptional(input: AddressInput): Address | null {
    const { line1, line2, town, postcode } = input;
    const isEmpty = [line1, line2, town, postcode].every((t) => !t.trim());

    return isEmpty ? null : Address.create(input);
  }
}

// Puts an address on one line: "12 Mill Lane, Leeds, LS1 4CV".
export function formatAddress(address: AddressInput): string {
  const { line1, line2, town, postcode } = address;

  return [line1, line2, town, postcode].filter(Boolean).join(", ");
}
