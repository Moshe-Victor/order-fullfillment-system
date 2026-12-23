import type { Metadata } from "next";

import { requireAccess } from "@/app/access";
import { EmptyPage } from "@/shared/layout/empty-page";

export const metadata: Metadata = { title: "Transfers" };

export default async function TransfersPage() {
  await requireAccess("transfers");

  return (
    <EmptyPage
      title="Transfers"
      description="Stock moving between the warehouse and the shops."
    />
  );
}
