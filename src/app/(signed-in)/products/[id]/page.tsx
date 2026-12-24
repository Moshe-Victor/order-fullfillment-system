import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";

import { requireAccess } from "@/app/access";
import { changePrice } from "@/app/(signed-in)/products/[id]/actions";
import { createGetProductUseCase } from "@/composition/products";
import { PriceForm } from "@/modules/products/ui/components/price-form";
import { VariantTable } from "@/modules/products/ui/components/variant-table";
import { NotFoundError } from "@/shared/domain/errors/domain.errors";
import { formatPence } from "@/shared/domain/money";
import { PageHeading } from "@/shared/layout/page-heading";

// `cache` means the page and its title share one read of the database.
const loadProduct = cache(async (id: string) => {
  await requireAccess("products");

  try {
    const getProduct = await createGetProductUseCase();
    return await getProduct.execute(id);
  } catch (error) {
    if (error instanceof NotFoundError) notFound();
    throw error;
  }
});

export async function generateMetadata({
  params,
}: PageProps<"/products/[id]">): Promise<Metadata> {
  const product = await loadProduct((await params).id);

  return { title: product.name };
}

export default async function ProductPage({
  params,
}: PageProps<"/products/[id]">) {
  const user = await requireAccess("products");
  const product = await loadProduct((await params).id);

  return (
    <div className="max-w-2xl space-y-6">
      <Link
        href="/products"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        All products
      </Link>
      <PageHeading title={product.name} description={product.category} />
      <section className="space-y-4 rounded-lg border p-4">
        <p>
          <span className="text-2xl font-semibold">
            {formatPence(product.pricePence)}
          </span>{" "}
          <span className="text-sm text-muted-foreground">including VAT</span>
        </p>
        {user.can("change-prices") && (
          <PriceForm
            price={(product.pricePence / 100).toFixed(2)}
            action={changePrice.bind(null, product.id)}
          />
        )}
      </section>
      <section className="space-y-3">
        <div>
          <h2 className="text-lg font-medium">Sizes and colours</h2>
          <p className="text-sm text-muted-foreground">
            Select a code to see its stock.
          </p>
        </div>
        <VariantTable variants={product.variants} />
      </section>
    </div>
  );
}
