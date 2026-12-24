"use client";

import { Button } from "@/shared/ui/button";

// Shown when a page can't load its data, such as when Supabase has paused the database.
export function LoadError({
  title,
  retry,
}: {
  title: string;
  retry: () => void;
}) {
  return (
    <div role="alert" className="space-y-4 rounded-lg border p-6">
      <div className="space-y-1">
        <h1 className="text-lg font-medium">{title}</h1>
        <p className="text-sm text-muted-foreground">
          The app couldn&apos;t read the database. If you haven&apos;t used it
          for a week, Supabase may have paused it. See &ldquo;If the app
          can&apos;t reach the database&rdquo; in README.md.
        </p>
      </div>
      <Button onClick={retry}>Try again</Button>
    </div>
  );
}
