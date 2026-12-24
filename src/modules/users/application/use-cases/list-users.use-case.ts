import type { UserAccount } from "@/modules/users/application/dtos/user-account.dto";
import type { UserAccountRepository } from "@/modules/users/application/ports/user-account.repository";

export interface ListUsersDependencies {
  userAccountRepository: UserAccountRepository;
}

// Lists everyone who can use the app, in name order.
export class ListUsersUseCase {
  private readonly userAccountRepository: UserAccountRepository;

  constructor({ userAccountRepository }: ListUsersDependencies) {
    this.userAccountRepository = userAccountRepository;
  }

  async execute(): Promise<UserAccount[]> {
    const accounts = await this.userAccountRepository.findAll();

    return accounts.sort((a, b) => a.name.localeCompare(b.name, "en-GB"));
  }
}
