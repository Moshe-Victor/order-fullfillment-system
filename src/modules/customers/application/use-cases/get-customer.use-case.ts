import type { CustomerRepository } from "@/modules/customers/application/ports/customer.repository";
import type { Customer } from "@/modules/customers/domain/entities/customer.entity";
import { NotFoundError } from "@/shared/domain/errors/domain.errors";
import { isUuid } from "@/shared/domain/validators/uuid.validator";

export interface GetCustomerDependencies {
  customerRepository: CustomerRepository;
}

// Finds one customer.
export class GetCustomerUseCase {
  private readonly customerRepository: CustomerRepository;

  constructor({ customerRepository }: GetCustomerDependencies) {
    this.customerRepository = customerRepository;
  }

  async execute(id: string): Promise<Customer> {
    // The id comes from the page's address, so it could be anything.
    const customer = isUuid(id)
      ? await this.customerRepository.findById(id)
      : null;

    if (!customer) throw new NotFoundError("That customer doesn't exist.");

    return customer;
  }
}
