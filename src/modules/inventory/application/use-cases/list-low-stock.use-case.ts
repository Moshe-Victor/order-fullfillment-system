import type { LowStockItem } from "@/modules/inventory/application/dtos/low-stock-item.dto";
import type { StockRepository } from "@/modules/inventory/application/ports/stock.repository";
import { isLowStock } from "@/modules/inventory/domain/low-stock";
import { compareItems } from "@/shared/domain/compare-items";

export interface ListLowStockDependencies {
  stockRepository: StockRepository;
}

// Lists what is running low in each location, with the fewest available first.
export class ListLowStockUseCase {
  private readonly stockRepository: StockRepository;

  constructor({ stockRepository }: ListLowStockDependencies) {
    this.stockRepository = stockRepository;
  }

  async execute(): Promise<LowStockItem[]> {
    const items = await this.stockRepository.findAllItems();

    return items
      .flatMap((item) =>
        Object.keys(item.onHand).map((locationId): LowStockItem => ({
          variantId: item.variantId,
          productName: item.productName,
          colour: item.colour,
          size: item.size,
          code: item.code,
          locationId,
          available: item.onHand[locationId] - item.reserved[locationId],
          lowStockLevel: item.lowStockLevel[locationId],
          requested: item.requested[locationId],
          inTransit: item.inTransit[locationId],
        })),
      )
      .filter(({ available, lowStockLevel }) =>
        isLowStock(available, lowStockLevel),
      )
      .sort((a, b) => a.available - b.available || compareItems(a, b));
  }
}
