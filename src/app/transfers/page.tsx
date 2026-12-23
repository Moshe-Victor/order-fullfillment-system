import type { Metadata } from "next";

import { EmptyPage } from "@/shared/layout/empty-page";

export const metadata: Metadata = { title: "Transfers" };

export default function TransfersPage() {
  return (
    <EmptyPage
      title="Transfers"
      description="Stock moving between the warehouse and the shops."
    />
  );
}
