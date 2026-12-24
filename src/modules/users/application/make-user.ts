import type { UserDetails } from "@/modules/users/application/dtos/user-account.dto";
import { User } from "@/modules/users/domain/entities/user.entity";

// Makes a user from what an admin chose. Only warehouse and shop staff keep a location, so a leftover
// choice isn't saved for anyone else.
export function makeUser(id: string, details: UserDetails): User {
  const { name, roles } = details;

  return User.create({
    id,
    name,
    roles,
    locationId: roles.includes("fulfilment") ? details.locationId : null,
  });
}
