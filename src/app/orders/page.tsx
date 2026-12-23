import type { Metadata } from "next";

import { EmptyPage } from "@/shared/layout/empty-page";

export const metadata: Metadata = { title: "Orders" };

export default function OrdersPage() {
  return (
    <EmptyPage
      title="Orders"
      description="Sales orders, from Draft to Delivered."
    />
  );
}
