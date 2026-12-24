import "server-only";

import { createSupabaseServerClient } from "@/infrastructure/supabase/server-client";
import { SupabaseLocationRepository } from "@/modules/inventory/adapters/repositories/supabase.location-repository";
import { SupabaseStockRepository } from "@/modules/inventory/adapters/repositories/supabase.stock-repository";
import { AdjustStockUseCase } from "@/modules/inventory/application/use-cases/adjust-stock.use-case";
import { GetStockItemUseCase } from "@/modules/inventory/application/use-cases/get-stock-item.use-case";
import { ListLocationsUseCase } from "@/modules/inventory/application/use-cases/list-locations.use-case";
import { ListLowStockUseCase } from "@/modules/inventory/application/use-cases/list-low-stock.use-case";
import { ListStockUseCase } from "@/modules/inventory/application/use-cases/list-stock.use-case";
import { SetLowStockLevelUseCase } from "@/modules/inventory/application/use-cases/set-low-stock-level.use-case";

async function createDependencies() {
  const supabase = await createSupabaseServerClient();

  return {
    locationRepository: new SupabaseLocationRepository(supabase),
    stockRepository: new SupabaseStockRepository(supabase),
  };
}

export async function createListLocationsUseCase() {
  return new ListLocationsUseCase(await createDependencies());
}

export async function createListStockUseCase() {
  return new ListStockUseCase(await createDependencies());
}

export async function createGetStockItemUseCase() {
  return new GetStockItemUseCase(await createDependencies());
}

export async function createAdjustStockUseCase() {
  return new AdjustStockUseCase(await createDependencies());
}

export async function createListLowStockUseCase() {
  return new ListLowStockUseCase(await createDependencies());
}

export async function createSetLowStockLevelUseCase() {
  return new SetLowStockLevelUseCase(await createDependencies());
}
