import { Info } from "lucide-react";

// Tells the person running the app which Supabase settings still need attention.
export function SetupNotice({ problems }: { problems: string[] }) {
  if (problems.length === 0) return null;

  return (
    <section
      aria-label="Supabase setup"
      className="flex gap-3 rounded-lg border bg-muted/50 p-4 text-sm"
    >
      <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <div className="min-w-0 space-y-1 wrap-anywhere">
        <p className="font-medium">The database isn&apos;t connected yet</p>
        <p className="text-muted-foreground">
          You can still look around. To connect Supabase later, follow
          &ldquo;Connect Supabase&rdquo; in README.md. Settings to fix:
        </p>
        <ul className="list-disc pl-5 text-muted-foreground">
          {problems.map((problem) => (
            <li key={problem}>{problem}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}
