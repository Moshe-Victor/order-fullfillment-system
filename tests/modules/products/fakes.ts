import type { ProductRepository } from "@/modules/products/application/ports/product.repository";
import { Product } from "@/modules/products/domain/entities/product.entity";
import { ProductVariant } from "@/modules/products/domain/entities/product-variant.entity";

function idFor(number: number) {
  return `30000000-0000-4000-8000-${String(number).padStart(12, "0")}`;
}

// Makes a T-shirt, with anything in `change` replaced.
export function makeProduct({
  number = 1,
  variants = [["Blue", "M"]],
  ...change
}: {
  number?: number;
  name?: string;
  category?: string;
  pricePence?: number;
  variants?: [colour: string, size: string][];
} = {}) {
  return Product.create({
    id: idFor(number),
    name: "Classic T-shirt",
    category: "T-shirts",
    pricePence: 1400,
    variants: variants.map(([colour, size], index) =>
      ProductVariant.create({
        id: idFor(number * 1000 + index),
        code: `TSH-00${number}-${colour.slice(0, 3).toUpperCase()}-${size}`,
        colour,
        size,
      }),
    ),
    ...change,
  });
}

// Keeps products in memory instead of a database.
export class InMemoryProductRepository implements ProductRepository {
  private products: Product[];

  constructor(products: Product[]) {
    this.products = products;
  }

  async findAll() {
    return this.products;
  }

  async findById(id: string) {
    return this.products.find((product) => product.id === id) ?? null;
  }

  async add(product: Product) {
    this.products = [...this.products, product];
  }

  async savePrice(changed: Product) {
    this.products = this.products.map((product) =>
      product.id === changed.id ? changed : product,
    );
  }
}
