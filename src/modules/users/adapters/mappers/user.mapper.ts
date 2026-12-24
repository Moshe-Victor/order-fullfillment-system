import type { Tables } from "@/infrastructure/supabase/database.types";
import { User } from "@/modules/users/domain/entities/user.entity";

// Turns a database row into a user, checking it on the way.
export function toUser(row: Tables<"profiles">): User {
  return User.create({
    id: row.id,
    name: row.name,
    roles: row.roles,
    locationId: row.location_id,
  });
}
