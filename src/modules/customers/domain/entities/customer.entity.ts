import { Address, type AddressInput } from "@/shared/domain/address";
import { ValidationError } from "@/shared/domain/errors/domain.errors";
import { isUuid } from "@/shared/domain/validators/uuid.validator";

const longestName = 100;
const longestEmail = 254;
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Digits, with the spaces, brackets and + that people put in phone numbers.
const phonePattern = /^\+?[\d\s()-]{7,29}$/;

interface CustomerProps {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: Address | null;
}

// Someone who buys. `create()` is the only way to make one, so every customer is valid.
export class Customer {
  readonly id: string;
  readonly name: string;
  // In small letters, so the same address can't be added twice.
  readonly email: string;
  // Empty when it isn't known.
  readonly phone: string;
  // Null when it isn't known. Someone who collects from a shop doesn't need one.
  readonly address: Address | null;

  private constructor({ id, name, email, phone, address }: CustomerProps) {
    this.id = id;
    this.name = name;
    this.email = email;
    this.phone = phone;
    this.address = address;

    Object.freeze(this);
  }

  static create(input: {
    id: string;
    name: string;
    email: string;
    phone: string;
    address: AddressInput;
  }): Customer {
    const { id } = input;
    const name = input.name.trim();
    const email = input.email.trim().toLowerCase();
    const phone = input.phone.trim();

    if (!isUuid(id)) {
      throw new ValidationError("The customer id must be a valid UUID.");
    }
    if (!name || name.length > longestName) {
      throw new ValidationError(
        `Enter a name of up to ${longestName} letters.`,
      );
    }
    if (!emailPattern.test(email) || email.length > longestEmail) {
      throw new ValidationError(
        "Enter an email address, such as name@example.com.",
      );
    }
    if (phone && !phonePattern.test(phone)) {
      throw new ValidationError(
        "Enter a phone number, such as 07700 900123, or leave it empty.",
      );
    }

    return new Customer({
      id,
      name,
      email,
      phone,
      address: Address.createOptional(input.address),
    });
  }
}
