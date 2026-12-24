import type {
  Database,
  Tables,
} from "@/infrastructure/supabase/database.types";
import type { UserAccount } from "@/modules/users/application/dtos/user-account.dto";
import { User } from "@/modules/users/domain/entities/user.entity";

type UserAccountRow =
  Database["public"]["Functions"]["list_users"]["Returns"][number];

// Turns a database row into a user, checking it on the way.
export function toUser(
  row: Pick<Tables<"profiles">, "id" | "name" | "roles" | "location_id">,
): User {
  return User.create({
    id: row.id,
    name: row.name,
    roles: row.roles,
    locationId: row.location_id,
  });
}

export function toUserAccount(row: UserAccountRow): UserAccount {
  const { id, name, roles, locationId } = toUser(row);

  return { id, name, email: row.email, roles, locationId };
}
