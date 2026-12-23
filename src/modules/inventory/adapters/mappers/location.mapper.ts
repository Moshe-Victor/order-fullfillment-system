import type { Tables } from "@/infrastructure/supabase/database.types";
import { Location } from "@/modules/inventory/domain/entities/location.entity";

// Turns a database row into a location, checking it on the way.
export function toLocation(row: Tables<"locations">): Location {
  return Location.create({ id: row.id, name: row.name, kind: row.kind });
}
