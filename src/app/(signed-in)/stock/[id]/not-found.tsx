import Link from "next/link";

import { PageHeading } from "@/shared/layout/page-heading";

export default function StockItemNotFound() {
  return (
    <div className="space-y-4">
      <PageHeading
        title="That item doesn't exist"
        description="Check the address, or look for it in the list."
      />
      <Link href="/stock" className="underline underline-offset-4">
        See all stock
      </Link>
    </div>
  );
}
