import {
  type Action,
  actionsByRole,
  type Area,
  areasByRole,
  isRole,
  type Role,
} from "@/modules/users/domain/roles";
import { ValidationError } from "@/shared/domain/errors/domain.errors";
import { isUuid } from "@/shared/domain/validators/uuid.validator";

interface UserProps {
  id: string;
  name: string;
  roles: readonly Role[];
}

// Someone who uses the app. `create()` is the only way to make one, so every user has a valid role.
export class User {
  readonly id: string;
  readonly name: string;
  readonly roles: readonly Role[];

  private constructor({ id, name, roles }: UserProps) {
    this.id = id;
    this.name = name;
    this.roles = Object.freeze([...roles]);

    Object.freeze(this);
  }

  static create(input: { id: string; name: string; roles: string[] }): User {
    const { id } = input;
    const name = input.name.trim();
    const roles = input.roles.filter(isRole);

    if (!isUuid(id)) {
      throw new ValidationError("The user id must be a valid UUID.");
    }
    if (!name) {
      throw new ValidationError("The user name is required.");
    }
    if (roles.length === 0) {
      throw new ValidationError("The user needs at least one role.");
    }
    if (roles.length !== input.roles.length) {
      throw new ValidationError("The user has a role that is not valid.");
    }

    return new User({ id, name, roles });
  }

  // Someone with several roles can open everything that any of them allows.
  canOpen(area: Area): boolean {
    return this.roles.some((role) => areasByRole[role].includes(area));
  }

  can(action: Action): boolean {
    return this.roles.some((role) => actionsByRole[role].includes(action));
  }
}
