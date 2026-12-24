"use client";

import type { ColDef } from "ag-grid-community";
import { AgGridReact } from "ag-grid-react";
import Link from "next/link";
import { useMemo } from "react";

import type { StockItem } from "@/modules/inventory/application/dtos/stock-item.dto";
import { searchStock } from "@/modules/inventory/application/search-stock";
import { useSearchInAddress } from "@/shared/hooks/use-search-in-address";
import { gridTheme } from "@/shared/lib/grid";
import { Input } from "@/shared/ui/input";

function addUp(counts: Record<string, number> = {}): number {
  return Object.values(counts).reduce((sum, count) => sum + count, 0);
}

function makeColumns(
  locations: { id: string; name: string }[],
): ColDef<StockItem>[] {
  return [
    {
      field: "productName",
      headerName: "Product",
      flex: 2,
      minWidth: 165,
      cellRenderer: ({ data }: { data: StockItem }) => (
        <Link
          href={`/stock/${data.variantId}`}
          aria-label={`${data.productName}, ${data.colour}, ${data.size}`}
          className="font-medium underline decoration-muted-foreground/50 underline-offset-4 hover:decoration-current"
        >
          {data.productName}
        </Link>
      ),
    },
    { field: "colour", flex: 1, minWidth: 95 },
    // The list already arrives with the smallest size first. Sorting by letters would mix them up.
    { field: "size", flex: 1, minWidth: 90, sortable: false },
    ...locations.map(({ id, name }): ColDef<StockItem> => ({
      colId: id,
      headerName: name,
      type: "rightAligned",
      flex: 1,
      minWidth: 146,
      valueGetter: ({ data }) => data?.onHand[id] ?? 0,
    })),
    {
      colId: "total",
      headerName: "Total",
      type: "rightAligned",
      flex: 1,
      minWidth: 75,
      valueGetter: ({ data }) => addUp(data?.onHand),
    },
    {
      colId: "available",
      headerName: "Available",
      type: "rightAligned",
      flex: 1,
      minWidth: 105,
      valueGetter: ({ data }) => addUp(data?.onHand) - addUp(data?.reserved),
    },
    { field: "code", flex: 1, minWidth: 150 },
  ];
}

// The stock table, with a search box that narrows it down as you type.
export function StockList({
  items,
  locations,
}: {
  items: StockItem[];
  locations: { id: string; name: string }[];
}) {
  const [search, setSearch] = useSearchInAddress();
  const found = useMemo(() => searchStock(items, search), [items, search]);
  const columns = useMemo(() => makeColumns(locations), [locations]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Input
          type="search"
          aria-label="Search stock"
          placeholder="Search by name, colour, size or code"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="max-w-sm"
        />
        <p role="status" className="text-sm text-muted-foreground">
          {found.length === 1
            ? "1 size and colour"
            : `${found.length.toLocaleString("en-GB")} sizes and colours`}
        </p>
      </div>
      {found.length > 0 ? (
        <div className="h-[calc(100svh-21rem)] min-h-96">
          <AgGridReact<StockItem>
            theme={gridTheme}
            rowData={found}
            columnDefs={columns}
            getRowId={({ data }) => data.variantId}
          />
        </div>
      ) : (
        <p className="rounded-lg border border-dashed p-12 text-center text-sm text-muted-foreground">
          {items.length === 0
            ? "There is no stock in the database yet."
            : "Nothing matches your search. Try fewer words."}
        </p>
      )}
    </div>
  );
}
