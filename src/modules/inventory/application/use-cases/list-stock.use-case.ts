import type { StockItem } from "@/modules/inventory/application/dtos/stock-item.dto";
import type { StockRepository } from "@/modules/inventory/application/ports/stock.repository";
import { compareItems } from "@/shared/domain/compare-items";

export interface ListStockDependencies {
  stockRepository: StockRepository;
}

export interface StockList {
  items: StockItem[];
  // How many items each location holds altogether, by the location's id.
  totals: Record<string, number>;
}

// Lists every size and colour with its stock: by product name, then colour, then smallest size first.
export class ListStockUseCase {
  private readonly stockRepository: StockRepository;

  constructor({ stockRepository }: ListStockDependencies) {
    this.stockRepository = stockRepository;
  }

  async execute(): Promise<StockList> {
    const items = await this.stockRepository.findAllItems();

    const totals: Record<string, number> = {};
    for (const { onHand } of items) {
      for (const [locationId, count] of Object.entries(onHand)) {
        totals[locationId] = (totals[locationId] ?? 0) + count;
      }
    }

    return {
      items: [...items].sort(compareItems),
      totals,
    };
  }
}
