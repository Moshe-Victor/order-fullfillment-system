import { PageHeading } from "@/shared/layout/page-heading";

// A placeholder for a page whose features haven't been built yet.
export function EmptyPage({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="space-y-6">
      <PageHeading title={title} description={description} />
      <div className="rounded-lg border border-dashed p-12 text-center text-sm text-muted-foreground">
        Nothing here yet. This page will be built in a later stage.
      </div>
    </div>
  );
}
