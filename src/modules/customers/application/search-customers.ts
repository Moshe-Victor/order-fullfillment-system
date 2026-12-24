import type { CustomerSummary } from "@/modules/customers/application/dtos/customer-summary.dto";
import { searchByWords } from "@/shared/domain/search";

// Finds customers by name, email, phone, town or postcode.
export function searchCustomers(
  customers: CustomerSummary[],
  search: string,
): CustomerSummary[] {
  return searchByWords(
    customers,
    search,
    ({ name, email, phone, town, postcode }) => [
      name,
      email,
      phone,
      town,
      postcode,
    ],
  );
}
