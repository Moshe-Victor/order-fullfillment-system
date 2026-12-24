import type { AddressInput } from "@/shared/domain/address";

// What someone types about a customer. The address is empty when it isn't known.
export interface CustomerDetails {
  name: string;
  email: string;
  phone: string;
  address: AddressInput;
}
