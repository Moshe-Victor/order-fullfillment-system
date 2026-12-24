import type { Metadata } from "next";

import { PageHeading } from "@/shared/layout/page-heading";

import { SampleDiagram } from "./sample-diagram";
import { SampleTable } from "./sample-table";

export const metadata: Metadata = { title: "Sandbox" };

export default function SandboxPage() {
  return (
    <div className="space-y-8">
      <PageHeading
        title="Sandbox"
        description="A place to try out the table and diagram tools. All of the data is made up."
      />
      <section className="space-y-3">
        <h2 className="text-lg font-medium">Sample table</h2>
        <SampleTable />
      </section>
      <section className="space-y-3">
        <h2 className="text-lg font-medium">Sample diagram</h2>
        <SampleDiagram />
      </section>
    </div>
  );
}
