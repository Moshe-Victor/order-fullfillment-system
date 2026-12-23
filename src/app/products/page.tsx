import type { Metadata } from "next";

import { EmptyPage } from "@/shared/layout/empty-page";

export const metadata: Metadata = { title: "Products" };

export default function ProductsPage() {
  return (
    <EmptyPage
      title="Products"
      description="The clothing and accessories you sell."
    />
  );
}
