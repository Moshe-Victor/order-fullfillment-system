import type { Metadata } from "next";

import { requireAccess } from "@/app/access";
import { requestTransfer } from "@/app/(signed-in)/transfers/new/actions";
import { createGetTransferChoicesUseCase } from "@/composition/transfers";
import { TransferForm } from "@/modules/transfers/ui/components/transfer-form";
import { BackLink } from "@/shared/layout/back-link";
import { PageHeading } from "@/shared/layout/page-heading";

export const metadata: Metadata = { title: "Request a transfer" };

export default async function NewTransferPage({
  searchParams,
}: PageProps<"/transfers/new">) {
  await requireAccess("transfers");

  const { to, item } = await searchParams;
  const getChoices = await createGetTransferChoicesUseCase();

  return (
    <div className="max-w-3xl space-y-6">
      <BackLink href="/transfers">All transfers</BackLink>
      <PageHeading
        title="Request a transfer"
        description="The items are set aside where they are until they're sent, so nobody else can promise them."
      />
      <TransferForm
        choices={await getChoices.execute()}
        toLocationId={typeof to === "string" ? to : undefined}
        variantId={typeof item === "string" ? item : undefined}
        action={requestTransfer}
      />
    </div>
  );
}
