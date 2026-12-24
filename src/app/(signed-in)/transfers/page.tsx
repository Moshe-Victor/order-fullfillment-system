import type { Metadata } from "next";
import Link from "next/link";

import { requireAccess } from "@/app/access";
import { createListTransfersUseCase } from "@/composition/transfers";
import { MissingItemsNotice } from "@/modules/transfers/ui/components/missing-items-notice";
import { TransferList } from "@/modules/transfers/ui/components/transfer-list";
import { PageHeading } from "@/shared/layout/page-heading";
import { cn } from "@/shared/lib/utils";
import { buttonVariants } from "@/shared/ui/button";

export const metadata: Metadata = { title: "Transfers" };

export default async function TransfersPage() {
  const user = await requireAccess("transfers");

  const listTransfers = await createListTransfersUseCase();
  const transfers = await listTransfers.execute();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <PageHeading
          title="Transfers"
          description="Stock moving between the warehouse and the shops, newest first."
        />
        <div className="flex flex-wrap gap-2">
          <Link
            href="/stock/low"
            className={cn(buttonVariants({ variant: "outline" }))}
          >
            See low stock
          </Link>
          <Link href="/transfers/new" className={buttonVariants()}>
            Request a transfer
          </Link>
        </div>
      </div>
      {user.can("check-missing-items") && (
        <MissingItemsNotice transfers={transfers} />
      )}
      <TransferList transfers={transfers} />
    </div>
  );
}
