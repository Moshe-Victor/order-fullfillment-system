import type { UserDetails } from "@/modules/users/application/dtos/user-account.dto";
import { makeUser } from "@/modules/users/application/make-user";
import type { UserAccountRepository } from "@/modules/users/application/ports/user-account.repository";
import type { User } from "@/modules/users/domain/entities/user.entity";
import { SignInDetails } from "@/modules/users/domain/sign-in-details";
import type { IdGenerator } from "@/shared/domain/services/id-generator";

export interface AddUserDependencies {
  userAccountRepository: UserAccountRepository;
  idGenerator: IdGenerator;
}

export interface NewUser extends UserDetails {
  email: string;
  password: string;
}

// Adds someone who can sign in straight away.
export class AddUserUseCase {
  private readonly userAccountRepository: UserAccountRepository;
  private readonly idGenerator: IdGenerator;

  constructor({ userAccountRepository, idGenerator }: AddUserDependencies) {
    this.userAccountRepository = userAccountRepository;
    this.idGenerator = idGenerator;
  }

  async execute({ email, password, ...details }: NewUser): Promise<User> {
    const user = makeUser(this.idGenerator.generate(), details);
    const signInDetails = SignInDetails.create({ email, password });

    await this.userAccountRepository.add(user, signInDetails);

    return user;
  }
}
