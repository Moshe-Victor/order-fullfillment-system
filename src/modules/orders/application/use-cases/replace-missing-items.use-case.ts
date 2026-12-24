import type { AvailableStockReader } from "@/modules/orders/application/ports/available-stock.reader";
import type { OrderRepository } from "@/modules/orders/application/ports/order.repository";
import {
  findSupplyState,
  planReplacements,
} from "@/modules/orders/domain/order-supply";
import {
  ConflictError,
  NotFoundError,
} from "@/shared/domain/errors/domain.errors";

export interface ReplaceMissingItemsDependencies {
  orderRepository: OrderRepository;
  availableStockReader: AvailableStockReader;
}

// Gets an order's missing items from the locations that the manager chose.
export class ReplaceMissingItemsUseCase {
  private readonly orderRepository: OrderRepository;
  private readonly availableStockReader: AvailableStockReader;

  constructor(dependencies: ReplaceMissingItemsDependencies) {
    this.orderRepository = dependencies.orderRepository;
    this.availableStockReader = dependencies.availableStockReader;
  }

  // `version` is the one that was on the screen.
  async execute(
    id: string,
    version: number,
    chosen: { variantId: string; fromLocationId: string }[],
  ): Promise<void> {
    const order = await this.orderRepository.findById(id);
    if (!order) throw new NotFoundError("That order doesn't exist.");
    if (order.version !== version) {
      throw new ConflictError(
        "Someone else has changed this order since you opened it. Check it before you carry on.",
      );
    }
    if (findSupplyState(order.status, order.lines) !== "items-missing") {
      throw new ConflictError("This order has nothing missing any more.");
    }

    const stock = await this.availableStockReader.findAvailable(
      order.lines.map(({ variantId }) => variantId),
    );

    await this.orderRepository.replaceMissing(
      id,
      version,
      planReplacements(order.lines, order.sendingLocation.id, stock, chosen),
    );
  }
}
