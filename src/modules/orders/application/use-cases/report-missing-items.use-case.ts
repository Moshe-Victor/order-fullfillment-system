import type { OrderRepository } from "@/modules/orders/application/ports/order.repository";
import { checkReport } from "@/modules/orders/domain/order-supply";
import {
  ConflictError,
  NotFoundError,
} from "@/shared/domain/errors/domain.errors";

export interface ReportMissingItemsDependencies {
  orderRepository: OrderRepository;
}

// Records that staff can't find some of an order's items, so the manager can decide what to do.
export class ReportMissingItemsUseCase {
  private readonly orderRepository: OrderRepository;

  constructor({ orderRepository }: ReportMissingItemsDependencies) {
    this.orderRepository = orderRepository;
  }

  // `version` is the one that was on the screen.
  async execute(
    id: string,
    version: number,
    missing: { variantId: string; quantity: number }[],
  ): Promise<void> {
    const order = await this.orderRepository.findById(id);
    if (!order) throw new NotFoundError("That order doesn't exist.");
    if (order.version !== version) {
      throw new ConflictError(
        "Someone else has changed this order since you opened it. Check it before you carry on.",
      );
    }

    checkReport(order.status, order.lines, missing);

    await this.orderRepository.reportMissing(id, version, missing);
  }
}
