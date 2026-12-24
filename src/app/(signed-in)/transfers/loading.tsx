import { PageHeading } from "@/shared/layout/page-heading";
import { Skeleton } from "@/shared/ui/skeleton";

// Shown while transfers are being read from the database.
export default function TransfersLoading() {
  return (
    <div className="space-y-6" aria-busy="true">
      <PageHeading title="Transfers" description="Loading…" />
      <Skeleton className="h-8 max-w-sm" />
      <Skeleton className="h-96" />
    </div>
  );
}
