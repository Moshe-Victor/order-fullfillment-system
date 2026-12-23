import type { LocationRepository } from "@/modules/inventory/application/ports/location.repository";
import type { Location } from "@/modules/inventory/domain/entities/location.entity";

export interface ListLocationsDependencies {
  locationRepository: LocationRepository;
}

// Lists every location that holds stock: warehouses first, then shops, each in name order.
export class ListLocationsUseCase {
  private readonly locationRepository: LocationRepository;

  constructor({ locationRepository }: ListLocationsDependencies) {
    this.locationRepository = locationRepository;
  }

  async execute(): Promise<Location[]> {
    const locations = await this.locationRepository.findAll();

    return [...locations].sort((a, b) =>
      a.kind === b.kind
        ? a.name.localeCompare(b.name, "en-GB")
        : a.kind === "warehouse"
          ? -1
          : 1,
    );
  }
}
