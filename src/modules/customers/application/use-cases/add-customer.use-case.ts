import type { CustomerDetails } from "@/modules/customers/application/dtos/customer-details.dto";
import type { CustomerRepository } from "@/modules/customers/application/ports/customer.repository";
import { Customer } from "@/modules/customers/domain/entities/customer.entity";
import type { IdGenerator } from "@/shared/domain/services/id-generator";

export interface AddCustomerDependencies {
  customerRepository: CustomerRepository;
  idGenerator: IdGenerator;
}

// Adds a customer.
export class AddCustomerUseCase {
  private readonly customerRepository: CustomerRepository;
  private readonly idGenerator: IdGenerator;

  constructor({ customerRepository, idGenerator }: AddCustomerDependencies) {
    this.customerRepository = customerRepository;
    this.idGenerator = idGenerator;
  }

  async execute(details: CustomerDetails): Promise<Customer> {
    const customer = Customer.create({
      ...details,
      id: this.idGenerator.generate(),
    });

    await this.customerRepository.add(customer);

    return customer;
  }
}
