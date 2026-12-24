import type { OrderInput } from "@/modules/orders/application/dtos/order-form.dto";
import { makeDraftOrder } from "@/modules/orders/application/make-draft-order";
import type { OrderRepository } from "@/modules/orders/application/ports/order.repository";
import type { OrderChoicesReader } from "@/modules/orders/application/ports/order-choices.reader";
import type { DraftOrder } from "@/modules/orders/domain/entities/draft-order.entity";
import type { IdGenerator } from "@/shared/domain/services/id-generator";

export interface CreateOrderDependencies {
  orderRepository: OrderRepository;
  orderChoicesReader: OrderChoicesReader;
  idGenerator: IdGenerator;
}

// Creates an order, which starts as a draft. It doesn't touch any stock.
export class CreateOrderUseCase {
  private readonly orderRepository: OrderRepository;
  private readonly orderChoicesReader: OrderChoicesReader;
  private readonly idGenerator: IdGenerator;

  constructor(dependencies: CreateOrderDependencies) {
    this.orderRepository = dependencies.orderRepository;
    this.orderChoicesReader = dependencies.orderChoicesReader;
    this.idGenerator = dependencies.idGenerator;
  }

  async execute(input: OrderInput): Promise<DraftOrder> {
    const order = await makeDraftOrder(
      this.idGenerator.generate(),
      input,
      this.orderChoicesReader,
    );

    await this.orderRepository.add(order);

    return order;
  }
}
