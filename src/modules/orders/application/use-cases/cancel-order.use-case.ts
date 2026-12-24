import type { OrderRepository } from "@/modules/orders/application/ports/order.repository";
import { checkCanCancel } from "@/modules/orders/domain/order-progress";
import {
  ConflictError,
  NotFoundError,
} from "@/shared/domain/errors/domain.errors";

export interface CancelOrderDependencies {
  orderRepository: OrderRepository;
}

// Cancels an order that hasn't left yet, which frees any stock set aside for it.
export class CancelOrderUseCase {
  private readonly orderRepository: OrderRepository;

  constructor({ orderRepository }: CancelOrderDependencies) {
    this.orderRepository = orderRepository;
  }

  // `version` is the one that was on the screen, so nobody cancels an order that has moved on
  // without seeing that first.
  async execute(id: string, version: number): Promise<void> {
    const order = await this.orderRepository.findById(id);
    if (!order) throw new NotFoundError("That order doesn't exist.");

    checkCanCancel(order.status);
    if (order.version !== version) {
      throw new ConflictError(
        "Someone else has changed this order since you opened it. Check it, then cancel it again if you still want to.",
      );
    }

    await this.orderRepository.changeStatus(id, version, "cancelled");
  }
}
