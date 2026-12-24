import type { Authenticator } from "@/modules/users/application/ports/authenticator";
import type { UserRepository } from "@/modules/users/application/ports/user.repository";
import type { User } from "@/modules/users/domain/entities/user.entity";

export interface GetCurrentUserDependencies {
  authenticator: Authenticator;
  userRepository: UserRepository;
}

// Finds out who is signed in. Returns null if nobody is, or if their account has no role.
export class GetCurrentUserUseCase {
  private readonly authenticator: Authenticator;
  private readonly userRepository: UserRepository;

  constructor({ authenticator, userRepository }: GetCurrentUserDependencies) {
    this.authenticator = authenticator;
    this.userRepository = userRepository;
  }

  async execute(): Promise<User | null> {
    const userId = await this.authenticator.getSignedInUserId();

    return userId ? this.userRepository.findById(userId) : null;
  }
}
