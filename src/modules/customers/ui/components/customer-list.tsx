"use client";

import type { ColDef } from "ag-grid-community";
import { AgGridReact } from "ag-grid-react";
import Link from "next/link";
import { useMemo } from "react";

import type { CustomerSummary } from "@/modules/customers/application/dtos/customer-summary.dto";
import { searchCustomers } from "@/modules/customers/application/search-customers";
import { useSearchInAddress } from "@/shared/hooks/use-search-in-address";
import { gridTheme } from "@/shared/lib/grid";
import { Input } from "@/shared/ui/input";

const columns: ColDef<CustomerSummary>[] = [
  {
    field: "name",
    flex: 1.5,
    minWidth: 170,
    cellRenderer: ({ data }: { data: CustomerSummary }) => (
      <Link
        href={`/customers/${data.id}`}
        className="font-medium underline decoration-muted-foreground/50 underline-offset-4 hover:decoration-current"
      >
        {data.name}
      </Link>
    ),
  },
  { field: "email", flex: 2, minWidth: 240 },
  { field: "phone", flex: 1, minWidth: 140, sortable: false },
  { field: "town", headerName: "Town or city", flex: 1, minWidth: 130 },
  { field: "postcode", flex: 1, minWidth: 110 },
];

// The customer table, with a search box that narrows it down as you type.
export function CustomerList({ customers }: { customers: CustomerSummary[] }) {
  const [search, setSearch] = useSearchInAddress();
  const found = useMemo(
    () => searchCustomers(customers, search),
    [customers, search],
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Input
          type="search"
          aria-label="Search customers"
          placeholder="Search by name, email, phone or town"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="max-w-sm"
        />
        <p role="status" className="text-sm text-muted-foreground">
          {found.length === 1
            ? "1 customer"
            : `${found.length.toLocaleString("en-GB")} customers`}
        </p>
      </div>
      {found.length > 0 ? (
        <div className="h-[calc(100svh-15rem)] min-h-96">
          <AgGridReact<CustomerSummary>
            theme={gridTheme}
            rowData={found}
            columnDefs={columns}
            getRowId={({ data }) => data.id}
          />
        </div>
      ) : (
        <p className="rounded-lg border border-dashed p-12 text-center text-sm text-muted-foreground">
          {customers.length === 0
            ? "There are no customers in the database yet."
            : "No customers match your search. Try fewer words."}
        </p>
      )}
    </div>
  );
}
