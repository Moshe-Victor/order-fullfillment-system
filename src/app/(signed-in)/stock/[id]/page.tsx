import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";

import { requireAccess } from "@/app/access";
import {
  adjustStock,
  setLowStockLevel,
} from "@/app/(signed-in)/stock/[id]/actions";
import {
  createGetStockItemUseCase,
  createListLocationsUseCase,
} from "@/composition/inventory";
import { historyLimit } from "@/modules/inventory/application/use-cases/get-stock-item.use-case";
import { AdjustmentForm } from "@/modules/inventory/ui/components/adjustment-form";
import { LowStockLevelForm } from "@/modules/inventory/ui/components/low-stock-level-form";
import { StockHistory } from "@/modules/inventory/ui/components/stock-history";
import { StockLevels } from "@/modules/inventory/ui/components/stock-levels";
import { NotFoundError } from "@/shared/domain/errors/domain.errors";
import { BackLink } from "@/shared/layout/back-link";
import { PageHeading } from "@/shared/layout/page-heading";

// `cache` means the page and its title share one read of the database.
const loadItem = cache(async (id: string) => {
  await requireAccess("stock");

  try {
    const getItem = await createGetStockItemUseCase();
    return await getItem.execute(id);
  } catch (error) {
    if (error instanceof NotFoundError) notFound();
    throw error;
  }
});

export async function generateMetadata({
  params,
}: PageProps<"/stock/[id]">): Promise<Metadata> {
  const { item } = await loadItem((await params).id);

  return {
    title: `Stock of ${item.productName}, ${item.colour}, ${item.size}`,
  };
}

export default async function StockItemPage({
  params,
}: PageProps<"/stock/[id]">) {
  const user = await requireAccess("stock");
  const { item, history } = await loadItem((await params).id);
  const listLocations = await createListLocationsUseCase();
  const locations = await listLocations.execute();
  const locationNames = locations.map(({ id, name }) => ({ id, name }));

  return (
    <div className="max-w-4xl space-y-6">
      <BackLink href="/stock">All stock</BackLink>
      <PageHeading
        title={item.productName}
        description={`${item.colour}, ${item.size} (${item.code})`}
      />
      <StockLevels item={item} locations={locationNames} />
      {user.can("adjust-stock") && (
        <>
          <AdjustmentForm
            locations={locationNames}
            action={adjustStock.bind(null, item.variantId)}
          />
          <LowStockLevelForm
            locations={locationNames}
            action={setLowStockLevel.bind(null, item.variantId)}
          />
        </>
      )}
      <section className="space-y-3">
        <div>
          <h2 className="text-lg font-medium">Stock history</h2>
          {history.length === historyLimit && (
            <p className="text-sm text-muted-foreground">
              Showing the latest {historyLimit} changes.
            </p>
          )}
        </div>
        <StockHistory history={history} locations={locationNames} />
      </section>
    </div>
  );
}
