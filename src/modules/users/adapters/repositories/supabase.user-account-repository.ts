import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/infrastructure/supabase/database.types";
import { toUserAccount } from "@/modules/users/adapters/mappers/user.mapper";
import type { UserAccount } from "@/modules/users/application/dtos/user-account.dto";
import type { UserAccountRepository } from "@/modules/users/application/ports/user-account.repository";
import type { User } from "@/modules/users/domain/entities/user.entity";
import type { SignInDetails } from "@/modules/users/domain/sign-in-details";
import {
  ConflictError,
  NotFoundError,
} from "@/shared/domain/errors/domain.errors";

// PostgreSQL's code for "this value must be unique, and it's already there".
const alreadyExists = "23505";

// Lists, adds and changes accounts through functions in the database, which only work for an admin.
export class SupabaseUserAccountRepository implements UserAccountRepository {
  private readonly supabase: SupabaseClient<Database>;

  constructor(supabase: SupabaseClient<Database>) {
    this.supabase = supabase;
  }

  async findAll(): Promise<UserAccount[]> {
    const { data, error } = await this.supabase.rpc("list_users");

    if (error) {
      throw new Error(`Couldn't read the users: ${error.message}`, {
        cause: error,
      });
    }

    return data.map(toUserAccount);
  }

  async add(user: User, { email, password }: SignInDetails): Promise<void> {
    const { error } = await this.supabase.rpc("add_user", {
      id: user.id,
      email,
      password,
      name: user.name,
      roles: [...user.roles],
      location_id: user.locationId ?? undefined,
    });

    if (error?.code === alreadyExists) {
      throw new ConflictError(
        "There's already a user with that email address.",
      );
    }
    if (error) {
      throw new Error(`Couldn't add the user: ${error.message}`, {
        cause: error,
      });
    }
  }

  async save(user: User): Promise<void> {
    const { data: found, error } = await this.supabase.rpc("change_user", {
      id: user.id,
      name: user.name,
      roles: [...user.roles],
      location_id: user.locationId ?? undefined,
    });

    if (error) {
      throw new Error(`Couldn't save the user: ${error.message}`, {
        cause: error,
      });
    }
    if (!found) throw new NotFoundError("That user doesn't exist.");
  }
}
