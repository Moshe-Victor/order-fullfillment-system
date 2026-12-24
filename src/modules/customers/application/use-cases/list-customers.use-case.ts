import type { CustomerSummary } from "@/modules/customers/application/dtos/customer-summary.dto";
import type { CustomerRepository } from "@/modules/customers/application/ports/customer.repository";

export interface ListCustomersDependencies {
  customerRepository: CustomerRepository;
}

// Lists every customer in name order.
export class ListCustomersUseCase {
  private readonly customerRepository: CustomerRepository;

  constructor({ customerRepository }: ListCustomersDependencies) {
    this.customerRepository = customerRepository;
  }

  async execute(): Promise<CustomerSummary[]> {
    const customers = await this.customerRepository.findAll();

    return customers
      .map(({ id, name, email, phone, address }) => ({
        id,
        name,
        email,
        phone,
        town: address?.town ?? "",
        postcode: address?.postcode ?? "",
      }))
      .sort((a, b) => a.name.localeCompare(b.name, "en-GB"));
  }
}
