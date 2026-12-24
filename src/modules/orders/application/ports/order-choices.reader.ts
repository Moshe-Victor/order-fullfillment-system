import type {
  CustomerChoice,
  ItemChoice,
  LocationChoice,
} from "@/modules/orders/application/dtos/order-form.dto";

// What orders need to know about customers, locations and products, which other modules look after.
export interface OrderChoicesReader {
  findCustomers(): Promise<CustomerChoice[]>;
  findLocations(): Promise<LocationChoice[]>;
  findItems(): Promise<ItemChoice[]>;
}
