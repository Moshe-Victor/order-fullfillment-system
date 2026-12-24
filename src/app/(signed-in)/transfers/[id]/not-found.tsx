import Link from "next/link";

import { PageHeading } from "@/shared/layout/page-heading";

export default function TransferNotFound() {
  return (
    <div className="space-y-4">
      <PageHeading
        title="That transfer doesn't exist"
        description="Check the address, or look for it in the list."
      />
      <Link href="/transfers" className="underline underline-offset-4">
        See all transfers
      </Link>
    </div>
  );
}
