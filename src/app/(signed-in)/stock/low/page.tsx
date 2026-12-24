import type { Metadata } from "next";

import { requireAccess } from "@/app/access";
import {
  createListLocationsUseCase,
  createListLowStockUseCase,
} from "@/composition/inventory";
import { LowStockList } from "@/modules/inventory/ui/components/low-stock-list";
import { BackLink } from "@/shared/layout/back-link";
import { PageHeading } from "@/shared/layout/page-heading";

export const metadata: Metadata = { title: "Low stock" };

export default async function LowStockPage() {
  const user = await requireAccess("stock");

  const [listLocations, listLowStock] = await Promise.all([
    createListLocationsUseCase(),
    createListLowStockUseCase(),
  ]);
  const [locations, items] = await Promise.all([
    listLocations.execute(),
    listLowStock.execute(),
  ]);

  return (
    <div className="space-y-6">
      <BackLink href="/stock">All stock</BackLink>
      <PageHeading
        title="Low stock"
        description="Items whose available number has fallen to their low-stock level, with the fewest first."
      />
      <LowStockList
        items={items}
        locations={locations.map(({ id, name }) => ({ id, name }))}
        startAt={user.locationId ?? ""}
        canRequest={user.can("transfer-stock")}
      />
    </div>
  );
}
