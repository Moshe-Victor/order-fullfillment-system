import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/infrastructure/supabase/database.types";
import { toLocation } from "@/modules/inventory/adapters/mappers/location.mapper";
import type { LocationRepository } from "@/modules/inventory/application/ports/location.repository";
import type { Location } from "@/modules/inventory/domain/entities/location.entity";

// Reads locations from Supabase.
export class SupabaseLocationRepository implements LocationRepository {
  private readonly supabase: SupabaseClient<Database>;

  constructor(supabase: SupabaseClient<Database>) {
    this.supabase = supabase;
  }

  async findAll(): Promise<Location[]> {
    const { data, error } = await this.supabase
      .from("locations")
      .select("id, name, kind");

    if (error) {
      throw new Error(`Couldn't read the locations: ${error.message}`, {
        cause: error,
      });
    }

    return data.map(toLocation);
  }
}
