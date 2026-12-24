import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { requireUser } from "@/app/access";
import {
  createListLocationsUseCase,
  createListLowStockUseCase,
} from "@/composition/inventory";
import { createGetOrderOverviewUseCase } from "@/composition/orders";
import { createListTransfersUseCase } from "@/composition/transfers";
import { LowStockCounts } from "@/modules/inventory/ui/components/low-stock-counts";
import { ConfirmedValue } from "@/modules/orders/ui/components/confirmed-value";
import { HeldUpOrders } from "@/modules/orders/ui/components/held-up-orders";
import { OrderStatusCounts } from "@/modules/orders/ui/components/order-status-counts";
import { TransfersInTransit } from "@/modules/transfers/ui/components/transfers-in-transit";
import { mainNavigation } from "@/shared/layout/navigation";
import { PageHeading } from "@/shared/layout/page-heading";
import { Skeleton } from "@/shared/ui/skeleton";

export const metadata: Metadata = { title: "Dashboard" };

async function Overview() {
  const [getOrderOverview, listTransfers, listLocations, listLowStock] =
    await Promise.all([
      createGetOrderOverviewUseCase(),
      createListTransfersUseCase(),
      createListLocationsUseCase(),
      createListLowStockUseCase(),
    ]);
  const [orders, transfers, locations, lowStock] = await Promise.all([
    getOrderOverview.execute(),
    listTransfers.execute(),
    listLocations.execute(),
    listLowStock.execute(),
  ]);

  return (
    <>
      <ConfirmedValue
        confirmedToday={orders.confirmedToday}
        confirmedInLastSevenDays={orders.confirmedInLastSevenDays}
      />
      <OrderStatusCounts
        countsByStatus={orders.countsByStatus}
        heldUp={orders.heldUp}
      />
      <div className="grid gap-4 lg:grid-cols-3">
        <HeldUpOrders orders={orders.heldUp} />
        <TransfersInTransit transfers={transfers} />
        <LowStockCounts items={lowStock} locations={locations} />
      </div>
    </>
  );
}

// Shown while the numbers are being read from the database.
function OverviewLoading() {
  return (
    <div className="space-y-6" aria-busy="true">
      <Skeleton className="h-40" />
      <Skeleton className="h-32" />
      <Skeleton className="h-60" />
    </div>
  );
}

export default async function DashboardPage() {
  const user = await requireUser();

  // The dashboard is also the home page. Anyone who can't see it starts on the first page they can.
  if (!user.canOpen("dashboard")) {
    const firstPage = mainNavigation.find(({ area }) => user.canOpen(area));

    redirect(firstPage?.href ?? "/no-access");
  }

  // This isn't a loading.tsx file, because other people would see it before they're sent on.
  return (
    <div className="space-y-6">
      <PageHeading
        title="Dashboard"
        description="An overview of orders, transfers and stock, as they are now."
      />
      <Suspense fallback={<OverviewLoading />}>
        <Overview />
      </Suspense>
    </div>
  );
}
