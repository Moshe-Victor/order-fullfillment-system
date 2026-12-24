import { PageHeading } from "@/shared/layout/page-heading";
import { Skeleton } from "@/shared/ui/skeleton";

// Shown while orders are being read from the database.
export default function OrdersLoading() {
  return (
    <div className="space-y-6" aria-busy="true">
      <PageHeading title="Orders" description="Loading…" />
      <Skeleton className="h-8 max-w-sm" />
      <Skeleton className="h-96" />
    </div>
  );
}
