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

const longestName = 100;

interface UserProps {
  id: string;
  name: string;
  roles: readonly Role[];
  locationId: string | null;
}

// Someone who uses the app. `create()` is the only way to make one, so every user has a valid role.
export class User {
  readonly id: string;
  readonly name: string;
  readonly roles: readonly Role[];
  // Where they work. Only warehouse and shop staff need one.
  readonly locationId: string | null;

  private constructor({ id, name, roles, locationId }: UserProps) {
    this.id = id;
    this.name = name;
    this.roles = Object.freeze([...roles]);
    this.locationId = locationId;

    Object.freeze(this);
  }

  static create(input: {
    id: string;
    name: string;
    roles: string[];
    locationId: string | null;
  }): User {
    const { id, locationId } = input;
    const name = input.name.trim();
    const roles = input.roles.filter(isRole);

    if (!isUuid(id)) {
      throw new ValidationError("The user id must be a valid UUID.");
    }
    if (!name || name.length > longestName) {
      throw new ValidationError(
        `Enter a name of up to ${longestName} letters.`,
      );
    }
    if (roles.length === 0) {
      throw new ValidationError("Choose at least one role.");
    }
    if (roles.length !== input.roles.length) {
      throw new ValidationError("The user has a role that is not valid.");
    }
    if (roles.includes("fulfilment") && !locationId) {
      throw new ValidationError(
        "Choose where they work. Warehouse and shop staff need a location.",
      );
    }

    return new User({ id, name, roles, locationId });
  }

  // Someone with several roles can open everything that any of them allows.
  canOpen(area: Area): boolean {
    return this.roles.some((role) => areasByRole[role].includes(area));
  }

  can(action: Action): boolean {
    return this.roles.some((role) => actionsByRole[role].includes(action));
  }

  // Warehouse and shop staff only pick, pack and send orders where they work. A manager can do it
  // everywhere.
  canFulfilAt(locationId: string): boolean {
    return this.can("fulfil-orders") && this.worksAt(locationId);
  }

  // The same goes for transfers: staff send them from where they work, and receive them there.
  canTransferAt(locationId: string): boolean {
    return this.can("transfer-stock") && this.worksAt(locationId);
  }

  private worksAt(locationId: string): boolean {
    return this.roles.includes("manager") || this.locationId === locationId;
  }
}
