import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { requireAccess } from "@/app/access";
import { editOrder } from "@/app/(signed-in)/orders/[id]/edit/actions";
import { loadOrder } from "@/app/(signed-in)/orders/load-order";
import { createGetOrderChoicesUseCase } from "@/composition/orders";
import { OrderForm } from "@/modules/orders/ui/components/order-form";
import { BackLink } from "@/shared/layout/back-link";
import { PageHeading } from "@/shared/layout/page-heading";

export const metadata: Metadata = { title: "Edit order" };

export default async function EditOrderPage({
  params,
}: PageProps<"/orders/[id]/edit">) {
  const user = await requireAccess("orders");
  if (!user.can("edit-orders")) redirect("/no-access");

  const order = await loadOrder((await params).id);
  if (order.status !== "draft") redirect(`/orders/${order.id}`);
  const getChoices = await createGetOrderChoicesUseCase();

  return (
    <div className="max-w-3xl space-y-6">
      <BackLink href={`/orders/${order.id}`}>Order {order.number}</BackLink>
      <PageHeading
        title={`Edit order ${order.number}`}
        description="You can change anything while it's a draft."
      />
      <OrderForm
        choices={await getChoices.execute()}
        order={order}
        action={editOrder.bind(null, order.id, order.version)}
      />
    </div>
  );
}
