import type { Metadata } from "next";

import { EmptyPage } from "@/shared/layout/empty-page";

export const metadata: Metadata = { title: "Stock" };

export default function StockPage() {
  return (
    <EmptyPage
      title="Stock"
      description="What you have at the warehouse and in each shop."
    />
  );
}
