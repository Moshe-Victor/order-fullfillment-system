import type { Metadata } from "next";

import { EmptyPage } from "@/shared/layout/empty-page";

export const metadata: Metadata = { title: "Customers" };

export default function CustomersPage() {
  return (
    <EmptyPage title="Customers" description="The people who buy from you." />
  );
}
