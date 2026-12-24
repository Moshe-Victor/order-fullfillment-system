import type { OrderSummary } from "@/modules/orders/application/dtos/order-summary.dto";
import { searchByWords } from "@/shared/domain/search";

// Finds orders by number or customer.
export function searchOrders(
  orders: OrderSummary[],
  search: string,
): OrderSummary[] {
  return searchByWords(orders, search, ({ number, customerName }) => [
    String(number),
    customerName,
  ]);
}
