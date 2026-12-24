"use client";

import type { ColDef } from "ag-grid-community";
import { AgGridReact } from "ag-grid-react";
import Link from "next/link";
import { useMemo, useState } from "react";

import type { LowStockItem } from "@/modules/inventory/application/dtos/low-stock-item.dto";
import { searchStock } from "@/modules/inventory/application/search-stock";
import { useSearchInAddress } from "@/shared/hooks/use-search-in-address";
import { gridTheme } from "@/shared/lib/grid";
import { Input } from "@/shared/ui/input";
import { NativeSelect, NativeSelectOption } from "@/shared/ui/native-select";

const linkStyle =
  "font-medium underline decoration-muted-foreground/50 underline-offset-4 hover:decoration-current";

function nameOf({ productName, colour, size }: LowStockItem) {
  return `${productName}, ${colour}, ${size}`;
}

function makeColumns(
  locationNames: Map<string, string>,
  canRequest: boolean,
): ColDef<LowStockItem>[] {
  return [
    {
      field: "productName",
      headerName: "Product",
      flex: 2,
      minWidth: 165,
      cellRenderer: ({ data }: { data: LowStockItem }) => (
        <Link
          href={`/stock/${data.variantId}`}
          aria-label={nameOf(data)}
          className={linkStyle}
        >
          {data.productName}
        </Link>
      ),
    },
    { field: "colour", flex: 1, minWidth: 90 },
    // Sorting by letters would mix the sizes up.
    { field: "size", flex: 1, minWidth: 80, sortable: false },
    {
      colId: "location",
      headerName: "Location",
      flex: 1.5,
      minWidth: 140,
      valueGetter: ({ data }) => data && locationNames.get(data.locationId),
    },
    {
      field: "available",
      type: "rightAligned",
      flex: 1,
      minWidth: 100,
    },
    {
      field: "lowStockLevel",
      headerName: "Low at",
      type: "rightAligned",
      flex: 1,
      minWidth: 80,
    },
    {
      field: "requested",
      type: "rightAligned",
      flex: 1,
      minWidth: 105,
    },
    {
      field: "inTransit",
      headerName: "In transit",
      type: "rightAligned",
      flex: 1,
      minWidth: 100,
    },
    ...(canRequest
      ? [
          {
            colId: "request",
            headerName: "Transfer",
            flex: 1,
            minWidth: 95,
            sortable: false,
            cellRenderer: ({ data }: { data: LowStockItem }) => (
              <Link
                href={`/transfers/new?${new URLSearchParams({ to: data.locationId, item: data.variantId })}`}
                aria-label={`Request ${nameOf(data)} for ${locationNames.get(data.locationId)}`}
                className={linkStyle}
              >
                Request
              </Link>
            ),
          } satisfies ColDef<LowStockItem>,
        ]
      : []),
  ];
}

// What's running low, for one location or all of them.
export function LowStockList({
  items,
  locations,
  startAt,
  canRequest,
}: {
  items: LowStockItem[];
  locations: { id: string; name: string }[];
  // The location to show first, by its id. Empty for all of them.
  startAt: string;
  // Whether to offer a transfer for each item.
  canRequest: boolean;
}) {
  const [search, setSearch] = useSearchInAddress();
  const [locationId, setLocationId] = useState(startAt);
  const found = useMemo(
    () =>
      searchStock(
        items.filter((item) => !locationId || item.locationId === locationId),
        search,
      ),
    [items, locationId, search],
  );
  const columns = useMemo(
    () =>
      makeColumns(
        new Map(locations.map(({ id, name }) => [id, name])),
        canRequest,
      ),
    [locations, canRequest],
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <NativeSelect
          aria-label="Location"
          value={locationId}
          onChange={(event) => setLocationId(event.target.value)}
        >
          <NativeSelectOption value="">All locations</NativeSelectOption>
          {locations.map(({ id, name }) => (
            <NativeSelectOption key={id} value={id}>
              {name}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        <Input
          type="search"
          aria-label="Search low stock"
          placeholder="Search by name, colour, size or code"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="max-w-sm"
        />
        <p role="status" className="text-sm text-muted-foreground">
          {found.length.toLocaleString("en-GB")} running low
        </p>
      </div>
      {found.length > 0 ? (
        <div className="h-[calc(100svh-15rem)] min-h-96">
          <AgGridReact<LowStockItem>
            theme={gridTheme}
            rowData={found}
            columnDefs={columns}
            getRowId={({ data }) => `${data.variantId} ${data.locationId}`}
          />
        </div>
      ) : (
        <p className="rounded-lg border border-dashed p-12 text-center text-sm text-muted-foreground">
          {search
            ? "Nothing that's low matches your search."
            : "Nothing is low."}
        </p>
      )}
    </div>
  );
}
