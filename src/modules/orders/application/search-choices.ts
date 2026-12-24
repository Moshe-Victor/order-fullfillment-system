import type {
  CustomerChoice,
  ItemChoice,
} from "@/modules/orders/application/dtos/order-form.dto";
import { searchByWords } from "@/shared/domain/search";

// Finds customers for the order form by name, email or phone.
export function searchCustomerChoices(
  customers: CustomerChoice[],
  search: string,
): CustomerChoice[] {
  return searchByWords(customers, search, ({ name, email, phone }) => [
    name,
    email,
    phone,
  ]);
}

// Finds items for the order form by product name, colour, size or code.
export function searchItemChoices(
  items: ItemChoice[],
  search: string,
): ItemChoice[] {
  return searchByWords(items, search, ({ productName, colour, size, code }) => [
    productName,
    colour,
    size,
    code,
  ]);
}
