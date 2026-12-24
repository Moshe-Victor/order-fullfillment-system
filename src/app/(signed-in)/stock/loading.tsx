import { PageHeading } from "@/shared/layout/page-heading";
import { Skeleton } from "@/shared/ui/skeleton";

// Shown while stock is being read from the database.
export default function StockLoading() {
  return (
    <div className="space-y-6" aria-busy="true">
      <PageHeading title="Stock" description="Loading…" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Skeleton className="h-20" />
        <Skeleton className="h-20" />
        <Skeleton className="h-20" />
      </div>
      <Skeleton className="h-8 max-w-sm" />
      <Skeleton className="h-96" />
    </div>
  );
}
