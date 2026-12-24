import type { Metadata } from "next";

import { requireAccess } from "@/app/access";
import { EmptyPage } from "@/shared/layout/empty-page";

export const metadata: Metadata = { title: "Orders" };

export default async function OrdersPage() {
  await requireAccess("orders");

  return (
    <EmptyPage
      title="Orders"
      description="Sales orders, from Draft to Delivered."
    />
  );
}
