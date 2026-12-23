import "server-only";

import { createSupabaseServerClient } from "@/infrastructure/supabase/server-client";
import { SupabaseUserRepository } from "@/modules/users/adapters/repositories/supabase.user-repository";
import { SupabaseAuthenticator } from "@/modules/users/adapters/supabase.authenticator";
import { GetCurrentUserUseCase } from "@/modules/users/application/use-cases/get-current-user.use-case";
import { SignInUseCase } from "@/modules/users/application/use-cases/sign-in.use-case";
import { SignOutUseCase } from "@/modules/users/application/use-cases/sign-out.use-case";

async function createDependencies() {
  const supabase = await createSupabaseServerClient();

  return {
    authenticator: new SupabaseAuthenticator(supabase),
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
