import type { ProductRepository } from "@/modules/products/application/ports/product.repository";
import type { Product } from "@/modules/products/domain/entities/product.entity";
import { NotFoundError } from "@/shared/domain/errors/domain.errors";

export interface ChangeProductPriceDependencies {
  productRepository: ProductRepository;
}

// Changes what a product costs, for all its sizes and colours.
export class ChangeProductPriceUseCase {
  private readonly productRepository: ProductRepository;

  constructor({ productRepository }: ChangeProductPriceDependencies) {
    this.productRepository = productRepository;
  }

  async execute(input: {
    productId: string;
    pricePence: number;
  }): Promise<Product> {
    const product = await this.productRepository.findById(input.productId);
    if (!product) throw new NotFoundError("That product doesn't exist.");

    const changed = product.withPrice(input.pricePence);
    await this.productRepository.savePrice(changed);

    return changed;
  }
}
