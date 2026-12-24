import type { ItemChoice } from "@/modules/orders/application/dtos/order-form.dto";
import { compareSizes } from "@/shared/domain/sizes";

// For sorting: by product name, then colour, then smallest size first.
export function compareItems(a: ItemChoice, b: ItemChoice): number {
  return (
    a.productName.localeCompare(b.productName, "en-GB") ||
    a.colour.localeCompare(b.colour, "en-GB") ||
    compareSizes(a.size, b.size)
  );
}
