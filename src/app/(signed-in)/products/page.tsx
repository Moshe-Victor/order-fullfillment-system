import type { Metadata } from "next";

import Link from "next/link";

import { requireAccess } from "@/app/access";
import { createListProductsUseCase } from "@/composition/products";
import { ProductList } from "@/modules/products/ui/components/product-list";
import { PageHeading } from "@/shared/layout/page-heading";
import { buttonVariants } from "@/shared/ui/button";

export const metadata: Metadata = { title: "Products" };

export default async function ProductsPage() {
  const user = await requireAccess("products");

  const listProducts = await createListProductsUseCase();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <PageHeading
          title="Products"
          description="The clothing and accessories you sell."
        />
        {user.can("add-products") && (
          <Link href="/products/new" className={buttonVariants()}>
            Add a product
          </Link>
        )}
      </div>
      <ProductList products={await listProducts.execute()} />
    </div>
  );
}
