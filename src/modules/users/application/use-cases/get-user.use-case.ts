import type { UserAccount } from "@/modules/users/application/dtos/user-account.dto";
import type { UserAccountRepository } from "@/modules/users/application/ports/user-account.repository";
import { NotFoundError } from "@/shared/domain/errors/domain.errors";

export interface GetUserDependencies {
  userAccountRepository: UserAccountRepository;
}

// Finds one person's account, for an admin.
export class GetUserUseCase {
  private readonly userAccountRepository: UserAccountRepository;

  constructor({ userAccountRepository }: GetUserDependencies) {
    this.userAccountRepository = userAccountRepository;
  }

  async execute(id: string): Promise<UserAccount> {
    const accounts = await this.userAccountRepository.findAll();
    const account = accounts.find((candidate) => candidate.id === id);

    if (!account) throw new NotFoundError("That user doesn't exist.");

    return account;
  }
}
