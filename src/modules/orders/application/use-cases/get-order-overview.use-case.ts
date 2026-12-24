import type { OrderOverview } from "@/modules/orders/application/dtos/order-overview.dto";
import type { OrderRepository } from "@/modules/orders/application/ports/order.repository";
import { summariseOrder } from "@/modules/orders/application/summarise-order";
import {
  countByStatus,
  sumConfirmed,
} from "@/modules/orders/domain/order-overview";
import type { Clock } from "@/shared/domain/services/clock";

export interface GetOrderOverviewDependencies {
  orderRepository: OrderRepository;
  clock: Clock;
}

// Gathers what the dashboard says about orders.
export class GetOrderOverviewUseCase {
  private readonly orderRepository: OrderRepository;
  private readonly clock: Clock;

  constructor({ orderRepository, clock }: GetOrderOverviewDependencies) {
    this.orderRepository = orderRepository;
    this.clock = clock;
  }

  async execute(): Promise<OrderOverview> {
    const orders = (await this.orderRepository.findAll()).map(summariseOrder);
    const now = this.clock.now();

    return {
      countsByStatus: countByStatus(orders),
      heldUp: orders
        .filter(({ supplyState }) => supplyState !== "ready")
        .sort(
          (a, b) =>
            Number(a.supplyState !== "items-missing") -
              Number(b.supplyState !== "items-missing") || a.number - b.number,
        ),
      confirmedToday: sumConfirmed(orders, 1, now),
      confirmedInLastSevenDays: sumConfirmed(orders, 7, now),
    };
  }
}
