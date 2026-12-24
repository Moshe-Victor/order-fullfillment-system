import type { AvailableStockReader } from "@/modules/orders/application/ports/available-stock.reader";
import type { OrderRepository } from "@/modules/orders/application/ports/order.repository";
import { checkCanConfirm } from "@/modules/orders/domain/order-confirmation";
import { countAvailable } from "@/modules/orders/domain/order-supply";
import { calculateOrderTotals } from "@/modules/orders/domain/order-totals";
import {
  ConflictError,
  NotFoundError,
} from "@/shared/domain/errors/domain.errors";

export interface ConfirmOrderDependencies {
  orderRepository: OrderRepository;
  availableStockReader: AvailableStockReader;
}

// Confirms a draft order, which fixes its items and prices and sets its stock aside. If
// some of it is in another location, that also requests a transfer.
export class ConfirmOrderUseCase {
  private readonly orderRepository: OrderRepository;
  private readonly availableStockReader: AvailableStockReader;

  constructor(dependencies: ConfirmOrderDependencies) {
    this.orderRepository = dependencies.orderRepository;
    this.availableStockReader = dependencies.availableStockReader;
  }

  // `seen` is the version and total that were on the screen, so nobody confirms something they
  // haven't seen.
  async execute(
    id: string,
    seen: { version: number; totalPence: number },
  ): Promise<void> {
    const order = await this.orderRepository.findById(id);
    if (!order) throw new NotFoundError("That order doesn't exist.");

    const stock = await this.availableStockReader.findAvailable(
      order.lines.map(({ variantId }) => variantId),
    );
    checkCanConfirm(
      order.status,
      order.lines.map((line) => ({
        ...line,
        available: countAvailable(line.variantId, stock),
      })),
    );

    const { itemsPence, totalPence } = calculateOrderTotals(
      order.method,
      order.lines,
    );
    if (order.version !== seen.version || totalPence !== seen.totalPence) {
      throw new ConflictError(
        "This order or one of its prices has changed since you opened it. Check the new total, then confirm it again.",
      );
    }

    await this.orderRepository.confirm(id, order.version, itemsPence);
  }
}
