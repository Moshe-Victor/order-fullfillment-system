import { PageHeading } from "@/shared/layout/page-heading";
import { Skeleton } from "@/shared/ui/skeleton";

// Shown while products are being read from the database.
export default function ProductsLoading() {
  return (
    <div className="space-y-6" aria-busy="true">
      <PageHeading title="Products" description="Loading…" />
      <Skeleton className="h-8 max-w-sm" />
      <Skeleton className="h-96" />
    </div>
  );
}
