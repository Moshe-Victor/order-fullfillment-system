import type { Metadata } from "next";

import { requireAccess } from "@/app/access";
import { EmptyPage } from "@/shared/layout/empty-page";

export const metadata: Metadata = { title: "Products" };

export default async function ProductsPage() {
  await requireAccess("products");

  return (
    <EmptyPage
      title="Products"
      description="The clothing and accessories you sell."
    />
  );
}
