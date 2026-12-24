import type { OrderRepository } from "@/modules/orders/application/ports/order.repository";
import { findNextStep } from "@/modules/orders/domain/order-progress";
import { checkIsSupplied } from "@/modules/orders/domain/order-supply";
import {
  ConflictError,
  NotFoundError,
} from "@/shared/domain/errors/domain.errors";

export interface MoveOrderOnDependencies {
  orderRepository: OrderRepository;
}

// Moves an order to its next step, from picking to delivered or collected.
export class MoveOrderOnUseCase {
  private readonly orderRepository: OrderRepository;

  constructor({ orderRepository }: MoveOrderOnDependencies) {
    this.orderRepository = orderRepository;
  }

  // `version` is the one that was on the screen, so two people pressing the button at once only
  // move the order one step.
  async execute(id: string, version: number): Promise<void> {
    const order = await this.orderRepository.findById(id);
    if (!order) throw new NotFoundError("That order doesn't exist.");
    if (order.version !== version) {
      throw new ConflictError(
        "Someone else has changed this order since you opened it. Check its status before you carry on.",
      );
    }

    const next = findNextStep(order.status, order.method);
    if (!next) throw new ConflictError("This order has no next step.");

    checkIsSupplied(order.status, order.lines);

    await this.orderRepository.changeStatus(id, version, next);
  }
}
