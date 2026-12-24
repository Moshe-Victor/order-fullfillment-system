import { ValidationError } from "@/shared/domain/errors/domain.errors";
import { isUuid } from "@/shared/domain/validators/uuid.validator";

interface StockLevelProps {
  variantId: string;
  locationId: string;
  onHand: number;
}

// How many of one size and colour are in one location. It can never be below zero.
export class StockLevel {
  readonly variantId: string;
  readonly locationId: string;
  readonly onHand: number;

  private constructor({ variantId, locationId, onHand }: StockLevelProps) {
    this.variantId = variantId;
    this.locationId = locationId;
    this.onHand = onHand;

    Object.freeze(this);
  }

  static create(input: StockLevelProps): StockLevel {
    const { variantId, locationId, onHand } = input;

    if (!isUuid(variantId)) {
      throw new ValidationError("The variant id must be a valid UUID.");
    }
    if (!isUuid(locationId)) {
      throw new ValidationError("The location id must be a valid UUID.");
    }
    if (!Number.isInteger(onHand) || onHand < 0) {
      throw new ValidationError("Stock must be a whole number, 0 or more.");
    }

    return new StockLevel({ variantId, locationId, onHand });
  }

  // Gives a copy with the new number. 5 adds five, and -2 takes two off.
  changeBy(quantity: number): StockLevel {
    if (this.onHand + quantity < 0) {
      throw new ValidationError(
        `You can't take off ${-quantity}, because there are only ${this.onHand} there.`,
      );
    }

    return StockLevel.create({ ...this, onHand: this.onHand + quantity });
  }
}
