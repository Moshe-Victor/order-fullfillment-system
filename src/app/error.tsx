"use client";

import { Button } from "@/shared/ui/button";

// Shown when a page can't open at all, such as when Supabase has paused the database.
export default function AppError({ retry }: { retry: () => void }) {
  return (
    <main
      role="alert"
      className="mx-auto max-w-lg space-y-4 px-4 py-24 text-center"
    >
      <div className="space-y-1">
        <h1 className="text-lg font-medium">
          The app couldn&apos;t open this page
        </h1>
        <p className="text-sm text-muted-foreground">
          It may not be able to reach the database. If you haven&apos;t used it
          for a week, Supabase may have paused it. See &ldquo;If the app
          can&apos;t reach the database&rdquo; in README.md.
        </p>
      </div>
      <Button onClick={retry}>Try again</Button>
    </main>
  );
}
