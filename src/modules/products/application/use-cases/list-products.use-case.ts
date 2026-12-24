import type { ProductSummary } from "@/modules/products/application/dtos/product-summary.dto";
import type { ProductRepository } from "@/modules/products/application/ports/product.repository";

export interface ListProductsDependencies {
  productRepository: ProductRepository;
}

// Lists every product in name order, with the colours and sizes it comes in.
export class ListProductsUseCase {
  private readonly productRepository: ProductRepository;

  constructor({ productRepository }: ListProductsDependencies) {
    this.productRepository = productRepository;
  }

  async execute(): Promise<ProductSummary[]> {
    const products = await this.productRepository.findAll();

    return products
      .map(({ id, name, category, pricePence, variants }) => ({
        id,
        name,
        category,
        pricePence,
        colours: [...new Set(variants.map(({ colour }) => colour))],
        sizes: [...new Set(variants.map(({ size }) => size))],
        codes: variants.map(({ code }) => code),
      }))
      .sort((a, b) => a.name.localeCompare(b.name, "en-GB"));
  }
}
