import type { StockRepository } from "@/modules/inventory/application/ports/stock.repository";
import { StockAdjustment } from "@/modules/inventory/domain/entities/stock-adjustment.entity";
import type { StockLevel } from "@/modules/inventory/domain/entities/stock-level.entity";
import { NotFoundError } from "@/shared/domain/errors/domain.errors";

export interface AdjustStockDependencies {
  stockRepository: StockRepository;
}

// Adds stock to one location, or takes it off, and records why.
export class AdjustStockUseCase {
  private readonly stockRepository: StockRepository;

  constructor({ stockRepository }: AdjustStockDependencies) {
    this.stockRepository = stockRepository;
  }

  async execute(input: {
    variantId: string;
    locationId: string;
    quantity: number;
    reason: string;
    note: string;
  }): Promise<StockLevel> {
    const adjustment = StockAdjustment.create(input);

    const level = await this.stockRepository.findLevel(
      adjustment.variantId,
      adjustment.locationId,
    );
    if (!level) throw new NotFoundError("That item or location doesn't exist.");

    // Stops here, with a helpful message, if there isn't enough to take off.
    level.changeBy(adjustment.quantity);

    return this.stockRepository.saveAdjustment(adjustment);
  }
}
