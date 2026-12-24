import { ValidationError } from "@/shared/domain/errors/domain.errors";
import { isEmail } from "@/shared/domain/validators/email.validator";

export const shortestPassword = 12;
// The sign-in service ignores anything after this many bytes. A plain letter is one byte.
export const longestPassword = 72;

// What a new user signs in with. `create()` is the only way to make one, so it's always valid.
export class SignInDetails {
  // In small letters, so the same address can't be added twice.
  readonly email: string;
  readonly password: string;

  private constructor(email: string, password: string) {
    this.email = email;
    this.password = password;

    Object.freeze(this);
  }

  static create(input: { email: string; password: string }): SignInDetails {
    // Spaces in a password count, so it's kept exactly as typed.
    const { password } = input;
    const email = input.email.trim().toLowerCase();

    if (!isEmail(email)) {
      throw new ValidationError(
        "Enter an email address, such as name@example.com.",
      );
    }
    if (
      password.length < shortestPassword ||
      new TextEncoder().encode(password).length > longestPassword
    ) {
      throw new ValidationError(
        `Enter a password of ${shortestPassword} to ${longestPassword} letters, numbers or symbols.`,
      );
    }

    return new SignInDetails(email, password);
  }
}
