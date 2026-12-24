import type { Metadata } from "next";

import { PageHeading } from "@/shared/layout/page-heading";

export const metadata: Metadata = { title: "No access" };

export default function NoAccessPage() {
  return (
    <PageHeading
      title="You can't open that page"
      description="Your role doesn't include it. The menu shows the pages you can use."
    />
  );
}
