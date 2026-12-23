import { ValidationError } from "@/shared/domain/errors/domain.errors";
import { isUuid } from "@/shared/domain/validators/uuid.validator";

const locationKinds = ["warehouse", "shop"] as const;

export type LocationKind = (typeof locationKinds)[number];

interface LocationProps {
  id: string;
  name: string;
  kind: LocationKind;
}

function isLocationKind(value: string): value is LocationKind {
  return locationKinds.some((kind) => kind === value);
}

// A place that holds stock. `create()` is the only way to make one, so every location is valid.
export class Location {
  readonly id: string;
  readonly name: string;
  readonly kind: LocationKind;

  private constructor({ id, name, kind }: LocationProps) {
    this.id = id;
    this.name = name;
    this.kind = kind;

    Object.freeze(this);
  }

  static create(input: { id: string; name: string; kind: string }): Location {
    const { id, kind } = input;
    const name = input.name.trim();

    if (!isUuid(id)) {
      throw new ValidationError("The location id must be a valid UUID.");
    }
    if (!name) {
      throw new ValidationError("The location name is required.");
    }
    if (!isLocationKind(kind)) {
      throw new ValidationError(`The location kind "${kind}" is not valid.`);
    }

    return new Location({ id, name, kind });
  }
}
