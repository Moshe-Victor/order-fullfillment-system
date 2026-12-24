import type { Product } from "@/modules/products/domain/entities/product.entity";

// What the use cases need from wherever products are stored.
export interface ProductRepository {
  findAll(): Promise<Product[]>;
  findById(id: string): Promise<Product | null>;
  // Saves a new product with its variants. Throws a ConflictError if its name or a code is taken.
  add(product: Product): Promise<void>;
  savePrice(product: Product): Promise<void>;
}
