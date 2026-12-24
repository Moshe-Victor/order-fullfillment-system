import type { Metadata } from "next";
import Link from "next/link";

import { requireAccess } from "@/app/access";
import {
  createListLocationsUseCase,
  createListStockUseCase,
} from "@/composition/inventory";
import { LocationList } from "@/modules/inventory/ui/components/location-list";
import { StockList } from "@/modules/inventory/ui/components/stock-list";
import { PageHeading } from "@/shared/layout/page-heading";
import { cn } from "@/shared/lib/utils";
import { buttonVariants } from "@/shared/ui/button";

export const metadata: Metadata = { title: "Stock" };

export default async function StockPage() {
  await requireAccess("stock");

  const [listLocations, listStock] = await Promise.all([
    createListLocationsUseCase(),
    createListStockUseCase(),
  ]);
  const [locations, { items, totals }] = await Promise.all([
    listLocations.execute(),
    listStock.execute(),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <PageHeading
          title="Stock"
          description="What each location has on hand. Available is the total minus what's set aside for orders and transfers."
        />
        <Link
          href="/stock/low"
          className={cn(buttonVariants({ variant: "outline" }))}
        >
          See low stock
        </Link>
      </div>
      <LocationList locations={locations} counts={totals} />
      <StockList
        items={items}
        locations={locations.map(({ id, name }) => ({ id, name }))}
      />
    </div>
  );
}
