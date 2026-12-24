import type { Metadata } from "next";

import { requireAccess } from "@/app/access";
import { createListProductsUseCase } from "@/composition/products";
import { ProductList } from "@/modules/products/ui/components/product-list";
import { PageHeading } from "@/shared/layout/page-heading";

export const metadata: Metadata = { title: "Products" };

export default async function ProductsPage() {
  await requireAccess("products");

  const listProducts = await createListProductsUseCase();

  return (
    <div className="space-y-6">
      <PageHeading
        title="Products"
        description="The clothing and accessories you sell."
      />
      <ProductList products={await listProducts.execute()} />
    </div>
  );
}
