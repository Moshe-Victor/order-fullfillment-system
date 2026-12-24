import {
  type AdjustmentReason,
  isAdjustmentReason,
  reasonsFor,
} from "@/modules/inventory/domain/reasons";
import { ValidationError } from "@/shared/domain/errors/domain.errors";
import { isUuid } from "@/shared/domain/validators/uuid.validator";

// The database has the same limits. The first one catches slips such as an extra zero.
const largestQuantity = 10_000;
const longestNote = 200;

interface StockAdjustmentProps {
  variantId: string;
  locationId: string;
  quantity: number;
  reason: AdjustmentReason;
  note: string;
}

// A change a manager wants to make to one stock number, and why.
export class StockAdjustment {
  readonly variantId: string;
  readonly locationId: string;
  // 5 adds five, and -2 takes two off.
  readonly quantity: number;
  readonly reason: AdjustmentReason;
  readonly note: string;

  private constructor(props: StockAdjustmentProps) {
    this.variantId = props.variantId;
    this.locationId = props.locationId;
    this.quantity = props.quantity;
    this.reason = props.reason;
    this.note = props.note;

    Object.freeze(this);
  }

  static create(input: {
    variantId: string;
    locationId: string;
    quantity: number;
    reason: string;
    note: string;
  }): StockAdjustment {
    const { variantId, locationId, quantity, reason } = input;
    const note = input.note.trim();

    if (!isUuid(variantId)) {
      throw new ValidationError("The variant id must be a valid UUID.");
    }
    if (!isUuid(locationId)) {
      throw new ValidationError("Choose a location.");
    }
    if (
      !Number.isInteger(quantity) ||
      quantity === 0 ||
      Math.abs(quantity) > largestQuantity
    ) {
      throw new ValidationError(
        `Enter a whole number from 1 to ${largestQuantity.toLocaleString("en-GB")}.`,
      );
    }
    if (!isAdjustmentReason(reason)) {
      throw new ValidationError("Choose a reason.");
    }
    if (!reasonsFor(quantity > 0 ? "add" : "take-off").includes(reason)) {
      throw new ValidationError(
        `That reason doesn't fit ${quantity > 0 ? "adding stock" : "taking stock off"}.`,
      );
    }
    if (note.length > longestNote) {
      throw new ValidationError(
        `Keep the note to ${longestNote} letters or fewer.`,
      );
    }

    return new StockAdjustment({
      variantId,
      locationId,
      quantity,
      reason,
      note,
    });
  }
}
