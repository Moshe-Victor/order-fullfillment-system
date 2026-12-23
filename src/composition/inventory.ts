import "server-only";

import { createSupabaseServerClient } from "@/infrastructure/supabase/server-client";
import { SupabaseLocationRepository } from "@/modules/inventory/adapters/repositories/supabase.location-repository";
import { ListLocationsUseCase } from "@/modules/inventory/application/use-cases/list-locations.use-case";

export async function createListLocationsUseCase() {
  const supabase = await createSupabaseServerClient();

  return new ListLocationsUseCase({
    locationRepository: new SupabaseLocationRepository(supabase),
  });
}
