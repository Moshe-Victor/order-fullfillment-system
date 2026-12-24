import type { Product } from "@/modules/products/domain/entities/product.entity";

// What the use cases need from wherever products are stored.
export interface ProductRepository {
  findAll(): Promise<Product[]>;
  findById(id: string): Promise<Product | null>;
  savePrice(product: Product): Promise<void>;
}
