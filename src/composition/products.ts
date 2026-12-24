import "server-only";

import { CryptoIdGenerator } from "@/infrastructure/ids/crypto.id-generator";
import { createSupabaseServerClient } from "@/infrastructure/supabase/server-client";
import { SupabaseProductRepository } from "@/modules/products/adapters/repositories/supabase.product-repository";
import { AddProductUseCase } from "@/modules/products/application/use-cases/add-product.use-case";
import { ChangeProductPriceUseCase } from "@/modules/products/application/use-cases/change-product-price.use-case";
import { GetProductUseCase } from "@/modules/products/application/use-cases/get-product.use-case";
import { ListProductsUseCase } from "@/modules/products/application/use-cases/list-products.use-case";

async function createDependencies() {
  const supabase = await createSupabaseServerClient();

  return { productRepository: new SupabaseProductRepository(supabase) };
}

export async function createListProductsUseCase() {
  return new ListProductsUseCase(await createDependencies());
}

export async function createGetProductUseCase() {
  return new GetProductUseCase(await createDependencies());
}

export async function createChangeProductPriceUseCase() {
  return new ChangeProductPriceUseCase(await createDependencies());
}

export async function createAddProductUseCase() {
  return new AddProductUseCase({
    ...(await createDependencies()),
    idGenerator: new CryptoIdGenerator(),
  });
}
