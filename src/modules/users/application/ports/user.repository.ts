import type { User } from "@/modules/users/domain/entities/user.entity";

// What the use cases need from wherever users are stored.
export interface UserRepository {
  findById(id: string): Promise<User | null>;
}
