import { ValidationError } from "@/shared/domain/errors/domain.errors";
import { isUuid } from "@/shared/domain/validators/uuid.validator";

interface StockLevelProps {
  variantId: string;
  locationId: string;
  onHand: number;
  reserved: number;
}

// How many of one size and colour are in one location. It can never be below zero, or below what's
// set aside for orders.
export class StockLevel {
  readonly variantId: string;
  readonly locationId: string;
  readonly onHand: number;
  // How many of them are set aside for confirmed orders and requested transfers.
  readonly reserved: number;

  private constructor(props: StockLevelProps) {
    this.variantId = props.variantId;
    this.locationId = props.locationId;
    this.onHand = props.onHand;
    this.reserved = props.reserved;

    Object.freeze(this);
  }

  static create(input: StockLevelProps): StockLevel {
    const { variantId, locationId, onHand, reserved } = input;

    if (!isUuid(variantId)) {
      throw new ValidationError("The variant id must be a valid UUID.");
    }
    if (!isUuid(locationId)) {
      throw new ValidationError("The location id must be a valid UUID.");
    }
    if (!Number.isInteger(onHand) || onHand < 0) {
      throw new ValidationError("Stock must be a whole number, 0 or more.");
    }

    if (!Number.isInteger(reserved) || reserved < 0 || reserved > onHand) {
      throw new ValidationError(
        "Reserved stock must be a whole number, from 0 to the number on hand.",
      );
    }

    return new StockLevel({ variantId, locationId, onHand, reserved });
  }

  // How many can still be promised or taken off.
  get available(): number {
    return this.onHand - this.reserved;
  }

  // Gives a copy with the new number. 5 adds five, and -2 takes two off.
  changeBy(quantity: number): StockLevel {
    if (this.available + quantity < 0) {
      throw new ValidationError(
        this.reserved > 0
          ? `You can't take off ${-quantity}. There are ${this.onHand} there, but ${this.reserved} of them are set aside for orders or transfers.`
          : `You can't take off ${-quantity}, because there are only ${this.onHand} there.`,
      );
    }

    return StockLevel.create({ ...this, onHand: this.onHand + quantity });
  }
}
