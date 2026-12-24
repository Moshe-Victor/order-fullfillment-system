import type { ProductRepository } from "@/modules/products/application/ports/product.repository";
import type { Product } from "@/modules/products/domain/entities/product.entity";
import { NotFoundError } from "@/shared/domain/errors/domain.errors";
import { isUuid } from "@/shared/domain/validators/uuid.validator";

export interface GetProductDependencies {
  productRepository: ProductRepository;
}

// Finds one product, with all its sizes and colours.
export class GetProductUseCase {
  private readonly productRepository: ProductRepository;

  constructor({ productRepository }: GetProductDependencies) {
    this.productRepository = productRepository;
  }

  async execute(id: string): Promise<Product> {
    // The id comes from the page's address, so it could be anything.
    const product = isUuid(id)
      ? await this.productRepository.findById(id)
      : null;

    if (!product) throw new NotFoundError("That product doesn't exist.");

    return product;
  }
}
