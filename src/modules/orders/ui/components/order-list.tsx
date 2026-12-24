"use client";

import type { ColDef } from "ag-grid-community";
import { AgGridReact } from "ag-grid-react";
import Link from "next/link";
import { useMemo } from "react";

import type { OrderSummary } from "@/modules/orders/application/dtos/order-summary.dto";
import { searchOrders } from "@/modules/orders/application/search-orders";
import { statusLabel } from "@/modules/orders/ui/labels";
import { formatPence } from "@/shared/domain/money";
import { useSearchInAddress } from "@/shared/hooks/use-search-in-address";
import { formatDateAndTime } from "@/shared/lib/dates";
import { gridTheme } from "@/shared/lib/grid";
import { Input } from "@/shared/ui/input";

const columns: ColDef<OrderSummary>[] = [
  {
    field: "number",
    headerName: "Order",
    flex: 1,
    minWidth: 80,
    cellRenderer: ({ data }: { data: OrderSummary }) => (
      <Link
        href={`/orders/${data.id}`}
        aria-label={`Order ${data.number}`}
        className="font-medium underline decoration-muted-foreground/50 underline-offset-4 hover:decoration-current"
      >
        {data.number}
      </Link>
    ),
  },
  { field: "customerName", headerName: "Customer", flex: 2, minWidth: 135 },
  {
    field: "status",
    flex: 1,
    minWidth: 150,
    valueGetter: ({ data }) =>
      data && statusLabel(data.status, data.method, data.supplyState),
  },
  {
    colId: "method",
    headerName: "Delivery or collection",
    flex: 2,
    minWidth: 222,
    valueGetter: ({ data }) =>
      data &&
      `${data.method === "delivery" ? "Delivery" : "Collection"}, ${data.sendingLocationName}`,
  },
  {
    field: "itemCount",
    headerName: "Items",
    type: "rightAligned",
    flex: 1,
    minWidth: 70,
  },
  {
    field: "totalPence",
    headerName: "Total (inc. VAT)",
    type: "rightAligned",
    flex: 1,
    minWidth: 140,
    valueFormatter: ({ value }) => formatPence(value),
  },
  {
    field: "createdAt",
    headerName: "Created",
    flex: 1.5,
    minWidth: 165,
    valueFormatter: ({ value }) => formatDateAndTime(value),
  },
];

// The order table, with a search box that narrows it down as you type.
export function OrderList({ orders }: { orders: OrderSummary[] }) {
  const [search, setSearch] = useSearchInAddress();
  const found = useMemo(() => searchOrders(orders, search), [orders, search]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Input
          type="search"
          aria-label="Search orders"
          placeholder="Search by order number or customer"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="max-w-sm"
        />
        <p role="status" className="text-sm text-muted-foreground">
          {found.length === 1
            ? "1 order"
            : `${found.length.toLocaleString("en-GB")} orders`}
        </p>
      </div>
      {found.length > 0 ? (
        <div className="h-[calc(100svh-15rem)] min-h-96">
          <AgGridReact<OrderSummary>
            theme={gridTheme}
            rowData={found}
            columnDefs={columns}
            getRowId={({ data }) => data.id}
          />
        </div>
      ) : (
        <p className="rounded-lg border border-dashed p-12 text-center text-sm text-muted-foreground">
          {orders.length === 0
            ? "There are no orders in the database yet."
            : "No orders match your search. Try fewer words."}
        </p>
      )}
    </div>
  );
}
