import { PageHeading } from "@/shared/layout/page-heading";
import { Skeleton } from "@/shared/ui/skeleton";

// Shown while users are being read from the database.
export default function UsersLoading() {
  return (
    <div className="space-y-6" aria-busy="true">
      <PageHeading title="Users" description="Loading…" />
      <Skeleton className="h-64" />
    </div>
  );
}
