import type { StockChange } from "@/modules/inventory/application/dtos/stock-change.dto";
import type { StockItem } from "@/modules/inventory/application/dtos/stock-item.dto";
import type { StockRepository } from "@/modules/inventory/application/ports/stock.repository";
import { NotFoundError } from "@/shared/domain/errors/domain.errors";
import { isUuid } from "@/shared/domain/validators/uuid.validator";

export const historyLimit = 100;

export interface GetStockItemDependencies {
  stockRepository: StockRepository;
}

// Finds the stock of one size and colour, with its latest changes.
export class GetStockItemUseCase {
  private readonly stockRepository: StockRepository;

  constructor({ stockRepository }: GetStockItemDependencies) {
    this.stockRepository = stockRepository;
  }

  async execute(
    variantId: string,
  ): Promise<{ item: StockItem; history: StockChange[] }> {
    // The id comes from the page's address, so it could be anything.
    if (!isUuid(variantId)) throw new NotFoundError("That item doesn't exist.");

    const [item, history] = await Promise.all([
      this.stockRepository.findItem(variantId),
      this.stockRepository.findHistory(variantId, historyLimit),
    ]);
    if (!item) throw new NotFoundError("That item doesn't exist.");

    return { item, history };
  }
}
