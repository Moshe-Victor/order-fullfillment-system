"use client";

import type { ColDef } from "ag-grid-community";
import { AgGridReact } from "ag-grid-react";

import { gridTheme } from "@/shared/lib/grid";

import { type SampleProduct, sampleProducts } from "./sample-data";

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
