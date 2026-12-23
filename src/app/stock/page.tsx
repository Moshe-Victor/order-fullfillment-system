import type { Metadata } from "next";

import { createListLocationsUseCase } from "@/composition/inventory";
import { getSetupProblems } from "@/composition/setup-status";
import { LocationList } from "@/modules/inventory/ui/components/location-list";
import { PageHeading } from "@/shared/layout/page-heading";

export const metadata: Metadata = { title: "Stock" };

export default function StockPage() {
  // Without settings there is nothing to read. The layout already explains how to connect.
  const connected = getSetupProblems().length === 0;

  return (
    <div className="space-y-6">
      <PageHeading
        title="Stock"
        description="The places that hold your stock."
      />
      {connected ? (
        <Locations />
      ) : (
        <p className="rounded-lg border border-dashed p-12 text-center text-sm text-muted-foreground">
          Your locations will appear here once the database is connected.
        </p>
      )}
    </div>
  );
}

async function Locations() {
  const listLocations = await createListLocationsUseCase();

  return <LocationList locations={await listLocations.execute()} />;
}
