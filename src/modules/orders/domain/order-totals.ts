// All amounts are whole pence and include VAT. See src/shared/domain/money.ts.

export type OrderMethod = "delivery" | "collection";

// Orders don't keep a copy of this, so changing it would change confirmed orders too.
const deliveryChargePence = 395;

export interface OrderTotals {
  itemsPence: number;
  deliveryPence: number;
  totalPence: number;
  // How much of the total is VAT. It's already in the total, not added on top.
  vatPence: number;
}

// Adds up an order. Delivery is a fixed charge, and collecting from a shop is free.
export function calculateOrderTotals(
  method: OrderMethod,
  lines: readonly { unitPricePence: number; quantity: number }[],
): OrderTotals {
  const itemsPence = lines.reduce(
    (sum, { unitPricePence, quantity }) => sum + unitPricePence * quantity,
    0,
  );
  const deliveryPence = method === "delivery" ? deliveryChargePence : 0;
  const totalPence = itemsPence + deliveryPence;

  return {
    itemsPence,
    deliveryPence,
    totalPence,
    // At 20%, a price of £120 is £100 plus £20 of VAT, so VAT is a sixth of the price.
    vatPence: Math.round(totalPence / 6),
  };
}
