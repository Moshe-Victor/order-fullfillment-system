import Link from "next/link";

import { PageHeading } from "@/shared/layout/page-heading";

export default function ProductNotFound() {
  return (
    <div className="space-y-4">
      <PageHeading
        title="That product doesn't exist"
        description="Check the address, or look for it in the list."
      />
      <Link href="/products" className="underline underline-offset-4">
        See all products
      </Link>
    </div>
  );
}
