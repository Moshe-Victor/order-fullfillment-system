import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/infrastructure/supabase/database.types";
import { toUser } from "@/modules/users/adapters/mappers/user.mapper";
import type { UserRepository } from "@/modules/users/application/ports/user.repository";
import type { User } from "@/modules/users/domain/entities/user.entity";

// Reads users from Supabase.
export class SupabaseUserRepository implements UserRepository {
  private readonly supabase: SupabaseClient<Database>;

  constructor(supabase: SupabaseClient<Database>) {
    this.supabase = supabase;
  }

  async findById(id: string): Promise<User | null> {
    const { data, error } = await this.supabase
      .from("profiles")
      .select("id, name, roles, location_id")
      .eq("id", id)
      .maybeSingle();

    if (error) {
      throw new Error(`Couldn't read the user: ${error.message}`, {
        cause: error,
      });
    }

    return data && toUser(data);
  }
}
