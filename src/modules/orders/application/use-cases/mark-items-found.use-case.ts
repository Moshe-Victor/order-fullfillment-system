import type { OrderRepository } from "@/modules/orders/application/ports/order.repository";
import { hasReportedMissing } from "@/modules/orders/domain/order-supply";
import {
  ConflictError,
  NotFoundError,
} from "@/shared/domain/errors/domain.errors";

export interface MarkItemsFoundDependencies {
  orderRepository: OrderRepository;
}

// Records that the items staff couldn't find have turned up, so the order can carry on.
export class MarkItemsFoundUseCase {
  private readonly orderRepository: OrderRepository;

  constructor({ orderRepository }: MarkItemsFoundDependencies) {
    this.orderRepository = orderRepository;
  }

  // `version` is the one that was on the screen.
  async execute(id: string, version: number): Promise<void> {
    const order = await this.orderRepository.findById(id);
    if (!order) throw new NotFoundError("That order doesn't exist.");
    if (order.version !== version || !hasReportedMissing(order.lines)) {
      throw new ConflictError(
        "Someone else has changed this order since you opened it. Check it before you carry on.",
      );
    }

    await this.orderRepository.reportMissing(id, version, []);
  }
}
