import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { requireAccess } from "@/app/access";
import { createOrder } from "@/app/(signed-in)/orders/new/actions";
import { createGetOrderChoicesUseCase } from "@/composition/orders";
import { OrderForm } from "@/modules/orders/ui/components/order-form";
import { BackLink } from "@/shared/layout/back-link";
import { PageHeading } from "@/shared/layout/page-heading";

export const metadata: Metadata = { title: "Create an order" };

export default async function NewOrderPage({
  searchParams,
}: PageProps<"/orders/new">) {
  const user = await requireAccess("orders");
  if (!user.can("edit-orders")) redirect("/no-access");

  const { customer } = await searchParams;
  const getChoices = await createGetOrderChoicesUseCase();

  return (
    <div className="max-w-3xl space-y-6">
      <BackLink href="/orders">All orders</BackLink>
      <PageHeading
        title="Create an order"
        description="It's saved as a draft, which you can still change until you confirm it."
      />
      <OrderForm
        choices={await getChoices.execute()}
        customerId={typeof customer === "string" ? customer : undefined}
        action={createOrder}
      />
    </div>
  );
}
