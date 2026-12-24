import type { CustomerDetails } from "@/modules/customers/application/dtos/customer-details.dto";
import type { CustomerRepository } from "@/modules/customers/application/ports/customer.repository";
import { Customer } from "@/modules/customers/domain/entities/customer.entity";
import { NotFoundError } from "@/shared/domain/errors/domain.errors";

export interface EditCustomerDependencies {
  customerRepository: CustomerRepository;
}

// Changes a customer's details. Orders keep the delivery address they were given.
export class EditCustomerUseCase {
  private readonly customerRepository: CustomerRepository;

  constructor({ customerRepository }: EditCustomerDependencies) {
    this.customerRepository = customerRepository;
  }

  async execute(id: string, details: CustomerDetails): Promise<Customer> {
    const customer = Customer.create({ ...details, id });

    if (!(await this.customerRepository.findById(id))) {
      throw new NotFoundError("That customer doesn't exist.");
    }
    await this.customerRepository.save(customer);

    return customer;
  }
}
