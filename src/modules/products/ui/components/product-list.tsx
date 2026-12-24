"use client";

import type { ColDef } from "ag-grid-community";
import { AgGridReact } from "ag-grid-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import type { ProductSummary } from "@/modules/products/application/dtos/product-summary.dto";
import { searchProducts } from "@/modules/products/application/search-products";
import { formatPence } from "@/shared/domain/money";
import { gridTheme } from "@/shared/lib/grid";
import { Input } from "@/shared/ui/input";

const columns: ColDef<ProductSummary>[] = [
  {
    field: "name",
    headerName: "Product",
    flex: 2,
    minWidth: 190,
    cellRenderer: ({ data }: { data: ProductSummary }) => (
      <Link
        href={`/products/${data.id}`}
        className="font-medium underline decoration-muted-foreground/50 underline-offset-4 hover:decoration-current"
      >
        {data.name}
      </Link>
    ),
  },
  {
    field: "pricePence",
    headerName: "Price (inc. VAT)",
    type: "rightAligned",
    flex: 1,
    minWidth: 145,
    valueFormatter: ({ value }) => formatPence(value),
  },
  { field: "category", flex: 1, minWidth: 160 },
  {
    field: "colours",
    flex: 1.5,
    minWidth: 180,
    sortable: false,
    valueFormatter: ({ value }) => value.join(", "),
  },
  {
    field: "sizes",
    flex: 1.5,
    minWidth: 190,
    sortable: false,
    valueFormatter: ({ value }) => value.join(", "),
  },
];

// The products table, with a search box that narrows it down as you type.
export function ProductList({ products }: { products: ProductSummary[] }) {
  const searchInAddress = useSearchParams().get("search") ?? "";
  const [search, setSearch] = useState(searchInAddress);
  const found = useMemo(
    () => searchProducts(products, search),
    [products, search],
  );

  // Keeps the search in the page's address, so it's still there after opening a product and going
  // back. It waits for a pause in the typing, because browsers limit how often the address changes.
  useEffect(() => {
    if (search === searchInAddress) return;

    const timer = setTimeout(() => {
      const query = search ? `?${new URLSearchParams({ search })}` : "";
      window.history.replaceState(null, "", window.location.pathname + query);
    }, 250);

    return () => clearTimeout(timer);
  }, [search, searchInAddress]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Input
          type="search"
          aria-label="Search products"
          placeholder="Search by name, colour, size or code"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="max-w-sm"
        />
        <p role="status" className="text-sm text-muted-foreground">
          {found.length === 1 ? "1 product" : `${found.length} products`}
        </p>
      </div>
      {found.length > 0 ? (
        <div className="h-[calc(100svh-15rem)] min-h-96">
          <AgGridReact<ProductSummary>
            theme={gridTheme}
            rowData={found}
            columnDefs={columns}
            getRowId={({ data }) => data.id}
          />
        </div>
      ) : (
        <p className="rounded-lg border border-dashed p-12 text-center text-sm text-muted-foreground">
          {products.length === 0
            ? "There are no products in the database yet."
            : "No products match your search. Try fewer words."}
        </p>
      )}
    </div>
  );
}
