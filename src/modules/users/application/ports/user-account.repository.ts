import type { UserAccount } from "@/modules/users/application/dtos/user-account.dto";
import type { User } from "@/modules/users/domain/entities/user.entity";
import type { SignInDetails } from "@/modules/users/domain/sign-in-details";

// What an admin's actions need from wherever accounts are stored. Only an admin may use it.
export interface UserAccountRepository {
  findAll(): Promise<UserAccount[]>;
  // Throws a ConflictError if someone already signs in with that email.
  add(user: User, signInDetails: SignInDetails): Promise<void>;
  // Throws a NotFoundError if the user doesn't exist.
  save(user: User): Promise<void>;
}
