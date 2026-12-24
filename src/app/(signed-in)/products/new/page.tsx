import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { requireAccess } from "@/app/access";
import { addProduct } from "@/app/(signed-in)/products/new/actions";
import { ProductForm } from "@/modules/products/ui/components/product-form";
import { PageHeading } from "@/shared/layout/page-heading";

export const metadata: Metadata = { title: "Add a product" };

export default async function NewProductPage() {
  const user = await requireAccess("products");
  if (!user.can("add-products")) redirect("/no-access");

  return (
    <div className="max-w-2xl space-y-6">
      <Link
        href="/products"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        All products
      </Link>
      <PageHeading
        title="Add a product"
        description="Every size and colour gets its own code, and starts with no stock."
      />
      <ProductForm action={addProduct} />
    </div>
  );
}
