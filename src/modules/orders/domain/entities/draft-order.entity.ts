import type { OrderMethod } from "@/modules/orders/domain/order-totals";
import { Address, type AddressInput } from "@/shared/domain/address";
import { ValidationError } from "@/shared/domain/errors/domain.errors";
import { isUuid } from "@/shared/domain/validators/uuid.validator";

// The database has the same limit on quantity. It catches slips such as an extra zero.
export const largestQuantity = 999;
const mostItems = 100;

export interface OrderItem {
  variantId: string;
  quantity: number;
}

interface DraftOrderProps {
  id: string;
  customerId: string;
  method: OrderMethod;
  sendingLocationId: string;
  address: Address | null;
  items: readonly OrderItem[];
}

// An order that can still be edited. It holds no prices, because they aren't fixed until it's
// confirmed. `create()` is the only way to make one, so every draft is valid.
export class DraftOrder {
  readonly id: string;
  readonly customerId: string;
  readonly method: OrderMethod;
  // Where it's packed. For a collection, it's the shop the customer collects from.
  readonly sendingLocationId: string;
  // Null for a collection.
  readonly address: Address | null;
  readonly items: readonly OrderItem[];

  private constructor(props: DraftOrderProps) {
    this.id = props.id;
    this.customerId = props.customerId;
    this.method = props.method;
    this.sendingLocationId = props.sendingLocationId;
    this.address = props.address;
    this.items = Object.freeze(
      props.items.map(({ variantId, quantity }) =>
        Object.freeze({ variantId, quantity }),
      ),
    );

    Object.freeze(this);
  }

  static create(input: {
    id: string;
    customerId: string;
    method: OrderMethod;
    sendingLocation: { id: string; kind: "warehouse" | "shop" };
    // Ignored for a collection.
    address: AddressInput;
    items: readonly OrderItem[];
  }): DraftOrder {
    const { id, customerId, method, sendingLocation, items } = input;

    if (!isUuid(id)) {
      throw new ValidationError("The order id must be a valid UUID.");
    }
    if (!isUuid(customerId)) {
      throw new ValidationError("Choose a customer.");
    }
    if (method === "collection" && sendingLocation.kind !== "shop") {
      throw new ValidationError("Choose a shop to collect from.");
    }
    if (items.length === 0) {
      throw new ValidationError("Add at least one item.");
    }
    if (items.length > mostItems) {
      throw new ValidationError(
        `An order can have up to ${mostItems} different items.`,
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

    return new DraftOrder({
      id,
      customerId,
      method,
      sendingLocationId: sendingLocation.id,
      address: method === "delivery" ? Address.create(input.address) : null,
      items,
    });
  }
}
