import type { OrderInput } from "@/modules/orders/application/dtos/order-form.dto";
import { makeDraftOrder } from "@/modules/orders/application/make-draft-order";
import type { OrderRepository } from "@/modules/orders/application/ports/order.repository";
import type { OrderChoicesReader } from "@/modules/orders/application/ports/order-choices.reader";
import type { DraftOrder } from "@/modules/orders/domain/entities/draft-order.entity";
import {
  ConflictError,
  NotFoundError,
} from "@/shared/domain/errors/domain.errors";

export interface EditOrderDependencies {
  orderRepository: OrderRepository;
  orderChoicesReader: OrderChoicesReader;
}

// Saves changes to a draft order.
export class EditOrderUseCase {
  private readonly orderRepository: OrderRepository;
  private readonly orderChoicesReader: OrderChoicesReader;

  constructor({ orderRepository, orderChoicesReader }: EditOrderDependencies) {
    this.orderRepository = orderRepository;
    this.orderChoicesReader = orderChoicesReader;
  }

  // `version` is the one that was opened for editing. See OrderRepository.
  async execute(
    id: string,
    version: number,
    input: OrderInput,
  ): Promise<DraftOrder> {
    const order = await makeDraftOrder(id, input, this.orderChoicesReader);

    const saved = await this.orderRepository.findById(id);
    if (!saved) throw new NotFoundError("That order doesn't exist.");
    if (saved.status !== "draft") {
      throw new ConflictError(
        "This order has been confirmed, so it can't be edited any more.",
      );
    }
    await this.orderRepository.save(order, version);

    return order;
  }
}
