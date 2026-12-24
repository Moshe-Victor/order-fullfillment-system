import type { ProductRepository } from "@/modules/products/application/ports/product.repository";
import {
  categories,
  isCategory,
  isColour,
  makeCode,
  productNumberIn,
} from "@/modules/products/domain/catalogue";
import { Product } from "@/modules/products/domain/entities/product.entity";
import { ProductVariant } from "@/modules/products/domain/entities/product-variant.entity";
import {
  ConflictError,
  ValidationError,
} from "@/shared/domain/errors/domain.errors";
import type { IdGenerator } from "@/shared/domain/services/id-generator";

export interface AddProductDependencies {
  productRepository: ProductRepository;
  idGenerator: IdGenerator;
}

// Adds a product in every chosen colour and size, and gives each one a code.
export class AddProductUseCase {
  private readonly productRepository: ProductRepository;
  private readonly idGenerator: IdGenerator;

  constructor({ productRepository, idGenerator }: AddProductDependencies) {
    this.productRepository = productRepository;
    this.idGenerator = idGenerator;
  }

  async execute(input: {
    name: string;
    category: string;
    pricePence: number;
    colours: string[];
    sizes: string[];
  }): Promise<Product> {
    const { name, category, pricePence } = input;

    if (!isCategory(category)) {
      throw new ValidationError("Choose a category from the list.");
    }

    const colours = [...new Set(input.colours)].filter(isColour);
    if (colours.length === 0) {
      throw new ValidationError("Choose at least one colour.");
    }

    const sizes = categories[category].sizes.filter((size) =>
      input.sizes.includes(size),
    );
    if (sizes.length === 0) {
      throw new ValidationError("Choose at least one size.");
    }

    const existing = await this.productRepository.findAll();
    const productNumber =
      Math.max(
        0,
        ...existing.flatMap(({ variants }) =>
          variants.map(({ code }) => productNumberIn(code)),
        ),
      ) + 1;

    const product = Product.create({
      id: this.idGenerator.generate(),
      name,
      category,
      pricePence,
      variants: colours.flatMap((colour) =>
        sizes.map((size) =>
          ProductVariant.create({
            id: this.idGenerator.generate(),
            code: makeCode({ category, productNumber, colour, size }),
            colour,
            size,
          }),
        ),
      ),
    });

    const sameName = existing.some(
      (other) => other.name.toLowerCase() === product.name.toLowerCase(),
    );
    if (sameName) {
      throw new ConflictError(
        `There's already a product called ${product.name}.`,
      );
    }

    await this.productRepository.add(product);

    return product;
  }
}
