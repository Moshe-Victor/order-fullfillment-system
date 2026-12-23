"use client";

import {
  AllCommunityModule,
  type ColDef,
  ModuleRegistry,
  themeQuartz,
} from "ag-grid-community";
import { AgGridReact } from "ag-grid-react";

import { type SampleProduct, sampleProducts } from "./sample-data";

ModuleRegistry.registerModules([AllCommunityModule]);

// Uses the shadcn/ui colours, so the table follows light and dark mode.
const gridTheme = themeQuartz.withParams({
  accentColor: "var(--primary)",
  backgroundColor: "var(--card)",
  borderColor: "var(--border)",
  browserColorScheme: "inherit",
  fontFamily: "inherit",
  foregroundColor: "var(--card-foreground)",
  headerBackgroundColor: "var(--muted)",
  headerTextColor: "var(--foreground)",
  rowHoverColor: "var(--accent)",
  wrapperBorderRadius: "var(--radius)",
});

const pounds = new Intl.NumberFormat("en-GB", {
  style: "currency",
  currency: "GBP",
});

const columns: ColDef<SampleProduct>[] = [
  { field: "name", headerName: "Product", flex: 2, minWidth: 150 },
  { field: "colour", flex: 1, minWidth: 100 },
  { field: "size", flex: 1, minWidth: 100 },
  {
    field: "price",
    headerName: "Price (inc. VAT)",
    type: "rightAligned",
    flex: 1,
    minWidth: 150,
    valueFormatter: ({ value }) => pounds.format(value),
  },
  { field: "stock", type: "rightAligned", flex: 1, minWidth: 100 },
];

export function SampleTable() {
  return (
    <AgGridReact<SampleProduct>
      theme={gridTheme}
      rowData={sampleProducts}
      columnDefs={columns}
      domLayout="autoHeight"
    />
  );
}
