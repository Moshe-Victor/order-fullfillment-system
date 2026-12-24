import type {
  Authenticator,
  Credentials,
} from "@/modules/users/application/ports/authenticator";
import type { UserAccount } from "@/modules/users/application/dtos/user-account.dto";
import type { UserAccountRepository } from "@/modules/users/application/ports/user-account.repository";
import type { UserRepository } from "@/modules/users/application/ports/user.repository";
import { User } from "@/modules/users/domain/entities/user.entity";
import type { SignInDetails } from "@/modules/users/domain/sign-in-details";
import {
  ConflictError,
  NotFoundError,
} from "@/shared/domain/errors/domain.errors";

export const priya = User.create({
  id: "20000000-0000-4000-8000-000000000001",
  name: "Priya Shah",
  roles: ["sales"],
  locationId: null,
});

export const priyasCredentials = {
  email: "priya@example.com",
  password: "a made-up password",
};

// Stands in for Supabase's sign-in service. It knows one account: Priya's.
export class FakeAuthenticator implements Authenticator {
  signedInUserId: string | null = null;

  async signIn({ email, password }: Credentials) {
    const matches =
      email === priyasCredentials.email &&
      password === priyasCredentials.password;

    this.signedInUserId = matches ? priya.id : null;

    return this.signedInUserId;
  }

  async signOut() {
    this.signedInUserId = null;
  }

  async getSignedInUserId() {
    return this.signedInUserId;
  }
}

export function repositoryWith(...users: User[]): UserRepository {
  return {
    findById: async (id) => users.find((user) => user.id === id) ?? null,
  };
}

export const danielsAccount: UserAccount = {
  id: "20000000-0000-4000-8000-000000000004",
  name: "Daniel Reed",
  email: "daniel@example.com",
  roles: ["admin"],
  locationId: null,
};

export const priyasAccount: UserAccount = {
  id: priya.id,
  name: priya.name,
  email: priyasCredentials.email,
  roles: ["sales"],
  locationId: null,
};

// Stands in for the accounts in Supabase.
export class FakeUserAccountRepository implements UserAccountRepository {
  accounts: UserAccount[];
  passwords: Record<string, string> = {};

  constructor(...accounts: UserAccount[]) {
    this.accounts = accounts;
  }

  async findAll() {
    return [...this.accounts];
  }

  async add(user: User, { email, password }: SignInDetails) {
    if (this.accounts.some((account) => account.email === email)) {
      throw new ConflictError(
        "There's already a user with that email address.",
      );
    }
    const { id, name, roles, locationId } = user;
    this.accounts.push({ id, name, email, roles, locationId });
    this.passwords[email] = password;
  }

  async save({ id, name, roles, locationId }: User) {
    const saved = this.accounts.find((account) => account.id === id);
    if (!saved) throw new NotFoundError("That user doesn't exist.");
    this.accounts = this.accounts.map((account) =>
      account.id === id ? { ...account, name, roles, locationId } : account,
    );
  }
}
