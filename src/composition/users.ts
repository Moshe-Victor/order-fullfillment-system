import "server-only";

import { CryptoIdGenerator } from "@/infrastructure/ids/crypto.id-generator";
import { createSupabaseServerClient } from "@/infrastructure/supabase/server-client";
import { SupabaseUserAccountRepository } from "@/modules/users/adapters/repositories/supabase.user-account-repository";
import { SupabaseUserRepository } from "@/modules/users/adapters/repositories/supabase.user-repository";
import { SupabaseAuthenticator } from "@/modules/users/adapters/supabase.authenticator";
import { AddUserUseCase } from "@/modules/users/application/use-cases/add-user.use-case";
import { ChangeUserUseCase } from "@/modules/users/application/use-cases/change-user.use-case";
import { GetCurrentUserUseCase } from "@/modules/users/application/use-cases/get-current-user.use-case";
import { GetUserUseCase } from "@/modules/users/application/use-cases/get-user.use-case";
import { ListUsersUseCase } from "@/modules/users/application/use-cases/list-users.use-case";
import { SignInUseCase } from "@/modules/users/application/use-cases/sign-in.use-case";
import { SignOutUseCase } from "@/modules/users/application/use-cases/sign-out.use-case";

async function createDependencies() {
  const supabase = await createSupabaseServerClient();

  return {
    authenticator: new SupabaseAuthenticator(supabase),
    userAccountRepository: new SupabaseUserAccountRepository(supabase),
    userRepository: new SupabaseUserRepository(supabase),
  };
}

export async function createSignInUseCase() {
  return new SignInUseCase(await createDependencies());
}

export async function createSignOutUseCase() {
  return new SignOutUseCase(await createDependencies());
}

export async function createGetCurrentUserUseCase() {
  return new GetCurrentUserUseCase(await createDependencies());
}

export async function createListUsersUseCase() {
  return new ListUsersUseCase(await createDependencies());
}

export async function createGetUserUseCase() {
  return new GetUserUseCase(await createDependencies());
}

export async function createAddUserUseCase() {
  return new AddUserUseCase({
    ...(await createDependencies()),
    idGenerator: new CryptoIdGenerator(),
  });
}

export async function createChangeUserUseCase() {
  return new ChangeUserUseCase(await createDependencies());
}
