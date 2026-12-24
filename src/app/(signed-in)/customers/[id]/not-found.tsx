import Link from "next/link";

import { PageHeading } from "@/shared/layout/page-heading";

export default function CustomerNotFound() {
  return (
    <div className="space-y-4">
      <PageHeading
        title="That customer doesn't exist"
        description="Check the address, or look for it in the list."
      />
      <Link href="/customers" className="underline underline-offset-4">
        See all customers
      </Link>
    </div>
  );
}
