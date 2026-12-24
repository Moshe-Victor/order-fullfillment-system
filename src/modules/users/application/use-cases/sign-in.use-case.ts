import type {
  Authenticator,
  Credentials,
} from "@/modules/users/application/ports/authenticator";
import type { UserRepository } from "@/modules/users/application/ports/user.repository";
import { AuthenticationError } from "@/shared/domain/errors/domain.errors";

export interface SignInDependencies {
  authenticator: Authenticator;
  userRepository: UserRepository;
}

// Signs someone in, as long as they have been given a role.
export class SignInUseCase {
  private readonly authenticator: Authenticator;
  private readonly userRepository: UserRepository;

  constructor({ authenticator, userRepository }: SignInDependencies) {
    this.authenticator = authenticator;
    this.userRepository = userRepository;
  }

  async execute(credentials: Credentials): Promise<void> {
    const userId = await this.authenticator.signIn(credentials);

    // Doesn't say which one is wrong, so nobody can use it to find out who has an account.
    if (!userId) {
      throw new AuthenticationError("The email or password isn't right.");
    }

    if (!(await this.userRepository.findById(userId))) {
      await this.authenticator.signOut();
      throw new AuthenticationError(
        "This account doesn't have a role yet. Ask your admin to add one.",
      );
    }
  }
}
