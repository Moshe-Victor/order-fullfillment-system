import type { Metadata } from "next";

import { requireAccess } from "@/app/access";
import { createListLocationsUseCase } from "@/composition/inventory";
import { LocationList } from "@/modules/inventory/ui/components/location-list";
import { PageHeading } from "@/shared/layout/page-heading";

export const metadata: Metadata = { title: "Stock" };

export default async function StockPage() {
  await requireAccess("stock");

  const listLocations = await createListLocationsUseCase();

  return (
    <div className="space-y-6">
      <PageHeading
        title="Stock"
        description="The places that hold your stock."
      />
      <LocationList locations={await listLocations.execute()} />
    </div>
  );
}
