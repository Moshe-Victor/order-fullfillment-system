import { compareItems } from "@/modules/orders/application/compare-items";
import type { OrderDetails } from "@/modules/orders/application/dtos/order-details.dto";
import type { AvailableStockReader } from "@/modules/orders/application/ports/available-stock.reader";
import type { OrderRepository } from "@/modules/orders/application/ports/order.repository";
import { calculateOrderTotals } from "@/modules/orders/domain/order-totals";
import { NotFoundError } from "@/shared/domain/errors/domain.errors";
import { isUuid } from "@/shared/domain/validators/uuid.validator";

export interface GetOrderDependencies {
  orderRepository: OrderRepository;
  availableStockReader: AvailableStockReader;
}

// Finds one order, with its items and totals.
export class GetOrderUseCase {
  private readonly orderRepository: OrderRepository;
  private readonly availableStockReader: AvailableStockReader;

  constructor({ orderRepository, availableStockReader }: GetOrderDependencies) {
    this.orderRepository = orderRepository;
    this.availableStockReader = availableStockReader;
  }

  async execute(id: string): Promise<OrderDetails> {
    // The id comes from the page's address, so it could be anything.
    const order = isUuid(id) ? await this.orderRepository.findById(id) : null;

    if (!order) throw new NotFoundError("That order doesn't exist.");

    return {
      ...order,
      lines: [...order.lines].sort(compareItems),
      totals: calculateOrderTotals(order.method, order.lines),
      available:
        order.status === "draft"
          ? await this.availableStockReader.findAvailable(
              order.sendingLocation.id,
              order.lines.map(({ variantId }) => variantId),
            )
          : null,
    };
  }
}
