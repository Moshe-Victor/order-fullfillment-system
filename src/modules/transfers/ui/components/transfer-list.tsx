"use client";

import type { ColDef } from "ag-grid-community";
import { AgGridReact } from "ag-grid-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo } from "react";

import type { TransferSummary } from "@/modules/transfers/application/dtos/transfer-summary.dto";
import { searchTransfers } from "@/modules/transfers/application/search-transfers";
import { reasonLabels, statusLabel } from "@/modules/transfers/ui/labels";
import { useSearchInAddress } from "@/shared/hooks/use-search-in-address";
import { formatDateAndTime } from "@/shared/lib/dates";
import { gridTheme } from "@/shared/lib/grid";
import { Input } from "@/shared/ui/input";

const columns: ColDef<TransferSummary>[] = [
  {
    field: "number",
    headerName: "Transfer",
    flex: 1,
    minWidth: 115,
    // The whole row opens the transfer too. The link shows that, and works from the keyboard.
    cellRenderer: ({ data }: { data: TransferSummary }) => (
      <span className="flex justify-between gap-3">
        <span className="font-medium tabular-nums">{data.number}</span>
        <Link
          href={`/transfers/${data.id}`}
          aria-label={`Open transfer ${data.number}`}
          className="font-medium underline underline-offset-4"
        >
          Open
        </Link>
      </span>
    ),
  },
  { field: "fromName", headerName: "From", flex: 1.5, minWidth: 140 },
  { field: "toName", headerName: "To", flex: 1.5, minWidth: 143 },
  {
    field: "status",
    flex: 1.5,
    minWidth: 160,
    valueGetter: ({ data }) =>
      data && statusLabel(data.status, data.missingCount),
  },
  {
    field: "itemCount",
    headerName: "Items",
    type: "rightAligned",
    flex: 1,
    minWidth: 78,
  },
  {
    field: "reason",
    flex: 2,
    minWidth: 180,
    // The longest reason goes onto a second line on a small screen.
    wrapText: true,
    autoHeight: true,
    cellClass: "py-2.5! leading-5!",
    valueGetter: ({ data }) => data && reasonLabels[data.reason],
  },
  {
    field: "requestedAt",
    headerName: "Requested",
    flex: 1.5,
    minWidth: 160,
    valueFormatter: ({ value }) => formatDateAndTime(value),
  },
];

// The transfer table, with a search box that narrows it down as you type.
export function TransferList({ transfers }: { transfers: TransferSummary[] }) {
  const router = useRouter();
  const [search, setSearch] = useSearchInAddress();
  const found = useMemo(
    () => searchTransfers(transfers, search),
    [transfers, search],
  );

  if (transfers.length === 0) {
    return (
      <p className="rounded-lg border border-dashed p-12 text-center text-sm text-muted-foreground">
        No stock has been moved yet. Request a transfer to start.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Input
          type="search"
          aria-label="Search transfers"
          placeholder="Search by transfer number or location"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="max-w-sm"
        />
        <p role="status" className="text-sm text-muted-foreground">
          {found.length === 1
            ? "1 transfer"
            : `${found.length.toLocaleString("en-GB")} transfers`}
        </p>
      </div>
      {found.length > 0 ? (
        <div className="h-[calc(100svh-15rem)] min-h-96">
          <AgGridReact<TransferSummary>
            theme={gridTheme}
            rowData={found}
            columnDefs={columns}
            getRowId={({ data }) => data.id}
            rowClass="cursor-pointer"
            onRowClicked={({ data, event }) => {
              // The link opens itself, so that it can also open in a new tab.
              if (!data || (event?.target as Element).closest("a")) return;
              router.push(`/transfers/${data.id}`);
            }}
          />
        </div>
      ) : (
        <p className="rounded-lg border border-dashed p-12 text-center text-sm text-muted-foreground">
          No transfers match your search. Try fewer words.
        </p>
      )}
    </div>
  );
}
