import {
  isTransferReason,
  type TransferReason,
} from "@/modules/transfers/domain/transfer-status";
import {
  ConflictError,
  ValidationError,
} from "@/shared/domain/errors/domain.errors";
import { isUuid } from "@/shared/domain/validators/uuid.validator";

// The database has the same limit on quantity. It catches slips such as an extra zero.
export const largestQuantity = 999;
const mostItems = 100;

export interface TransferItem {
  variantId: string;
  quantity: number;
}

interface TransferRequestProps {
  id: string;
  fromLocationId: string;
  toLocationId: string;
  reason: TransferReason;
  items: readonly TransferItem[];
}

// Someone asking for stock to move from one location to another. `create()` is the only way to make
// one, so every request is valid.
export class TransferRequest {
  readonly id: string;
  readonly fromLocationId: string;
  readonly toLocationId: string;
  readonly reason: TransferReason;
  readonly items: readonly TransferItem[];

  private constructor(props: TransferRequestProps) {
    this.id = props.id;
    this.fromLocationId = props.fromLocationId;
    this.toLocationId = props.toLocationId;
    this.reason = props.reason;
    this.items = Object.freeze(
      props.items.map(({ variantId, quantity }) =>
        Object.freeze({ variantId, quantity }),
      ),
    );

    Object.freeze(this);
  }

  static create(input: {
    id: string;
    fromLocationId: string;
    toLocationId: string;
    reason: string;
    items: readonly TransferItem[];
  }): TransferRequest {
    const { id, fromLocationId, toLocationId, reason, items } = input;

    if (!isUuid(id)) {
      throw new ValidationError("The transfer id must be a valid UUID.");
    }
    if (!isUuid(fromLocationId)) {
      throw new ValidationError("Choose where the stock leaves from.");
    }
    if (!isUuid(toLocationId)) {
      throw new ValidationError("Choose where the stock is going.");
    }
    if (fromLocationId === toLocationId) {
      throw new ValidationError("Choose two different locations.");
    }
    if (!isTransferReason(reason)) {
      throw new ValidationError("Choose a reason.");
    }
    if (items.length === 0) {
      throw new ValidationError("Add at least one item.");
    }
    if (items.length > mostItems) {
      throw new ValidationError(
        `A transfer can have up to ${mostItems} different items.`,
      );
    }
    if (new Set(items.map(({ variantId }) => variantId)).size < items.length) {
      throw new ValidationError(
        "The same item is there twice. Change its quantity instead.",
      );
    }
    for (const { variantId, quantity } of items) {
      if (!isUuid(variantId)) {
        throw new ValidationError("The variant id must be a valid UUID.");
      }
      if (
        !Number.isInteger(quantity) ||
        quantity < 1 ||
        quantity > largestQuantity
      ) {
        throw new ValidationError(
          `Each quantity must be a whole number from 1 to ${largestQuantity}.`,
        );
      }
    }

    return new TransferRequest({
      id,
      fromLocationId,
      toLocationId,
      reason,
      items,
    });
  }

  // Stops unless the location it leaves from can spare everything. `available` is by variant id.
  checkEnough(available: Record<string, number>): void {
    if (
      this.items.some(
        ({ variantId, quantity }) => quantity > (available[variantId] ?? 0),
      )
    ) {
      throw new ConflictError(
        "There isn't enough available for this transfer. Check the numbers beside each item.",
      );
    }
  }
}
