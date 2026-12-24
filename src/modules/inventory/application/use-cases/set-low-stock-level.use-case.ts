import type { StockRepository } from "@/modules/inventory/application/ports/stock.repository";
import { checkLowStockLevel } from "@/modules/inventory/domain/low-stock";

export interface SetLowStockLevelDependencies {
  stockRepository: StockRepository;
}

// Changes when one size and colour counts as running low in one location.
export class SetLowStockLevelUseCase {
  private readonly stockRepository: StockRepository;

  constructor({ stockRepository }: SetLowStockLevelDependencies) {
    this.stockRepository = stockRepository;
  }

  async execute(input: {
    variantId: string;
    locationId: string;
    level: number;
  }): Promise<void> {
    checkLowStockLevel(input.level);

    await this.stockRepository.saveLowStockLevel(
      input.variantId,
      input.locationId,
      input.level,
    );
  }
}
