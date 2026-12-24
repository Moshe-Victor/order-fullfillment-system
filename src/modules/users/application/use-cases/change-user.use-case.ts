import type { UserDetails } from "@/modules/users/application/dtos/user-account.dto";
import { makeUser } from "@/modules/users/application/make-user";
import type { UserAccountRepository } from "@/modules/users/application/ports/user-account.repository";
import type { User } from "@/modules/users/domain/entities/user.entity";
import { ValidationError } from "@/shared/domain/errors/domain.errors";

export interface ChangeUserDependencies {
  userAccountRepository: UserAccountRepository;
}

// Changes someone's name, roles and location. It counts from the next page they open.
export class ChangeUserUseCase {
  private readonly userAccountRepository: UserAccountRepository;

  constructor({ userAccountRepository }: ChangeUserDependencies) {
    this.userAccountRepository = userAccountRepository;
  }

  // `adminId` is the admin making the change.
  async execute(
    id: string,
    details: UserDetails,
    adminId: string,
  ): Promise<User> {
    const user = makeUser(id, details);

    // This way there's always at least one admin left.
    if (id === adminId && !user.roles.includes("admin")) {
      throw new ValidationError(
        "You can't remove your own admin role. Another admin can do it.",
      );
    }
    await this.userAccountRepository.save(user);

    return user;
  }
}
