import type {
  Authenticator,
  Credentials,
} from "@/modules/users/application/ports/authenticator";
import type { UserRepository } from "@/modules/users/application/ports/user.repository";
import { User } from "@/modules/users/domain/entities/user.entity";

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
