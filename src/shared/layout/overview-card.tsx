import Link from "next/link";
import type { ReactNode } from "react";

import { cn } from "@/shared/lib/utils";

const linkStyle =
  "font-medium underline decoration-muted-foreground/50 underline-offset-4 hover:decoration-current";

// A box on the dashboard with a title, how many there are, a short list and a link to the full page.
export function OverviewCard({
  title,
  count,
  emptyText,
  link,
  children,
}: {
  title: string;
  count: number;
  // Shown instead of the list when there are none.
  emptyText: string;
  link: { href: string; text: string };
  children: ReactNode;
}) {
  return (
    <section
      aria-label={title}
      className="flex flex-col gap-3 rounded-lg border bg-card p-4 text-sm"
    >
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="text-lg font-medium">{title}</h2>
        <p className="text-2xl font-semibold">
          {count.toLocaleString("en-GB")}
        </p>
      </div>
      {count > 0 ? (
        <ul className="max-h-80 divide-y overflow-y-auto">{children}</ul>
      ) : (
        <p className="text-muted-foreground">{emptyText}</p>
      )}
      <Link href={link.href} className={cn(linkStyle, "mt-auto self-start")}>
        {link.text}
      </Link>
    </section>
  );
}

// One order or transfer in the list.
export function OverviewItem({
  href,
  name,
  detail,
  note,
  isUrgent = false,
}: {
  href: string;
  name: string;
  detail: string;
  note: string;
  isUrgent?: boolean;
}) {
  return (
    <li className="flex justify-between gap-4 py-2">
      <div className="min-w-0 wrap-anywhere">
        <Link href={href} className={linkStyle}>
          {name}
        </Link>
        <p className="text-muted-foreground">{detail}</p>
      </div>
      <p
        className={cn(
          "shrink-0 text-right",
          isUrgent && "font-medium text-destructive",
        )}
      >
        {note}
      </p>
    </li>
  );
}
