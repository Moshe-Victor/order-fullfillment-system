import type { Location } from "@/modules/inventory/domain/entities/location.entity";

// What the use cases need from wherever locations are stored.
export interface LocationRepository {
  findAll(): Promise<Location[]>;
}
