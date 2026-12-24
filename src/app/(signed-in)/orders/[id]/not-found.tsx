import Link from "next/link";

import { PageHeading } from "@/shared/layout/page-heading";

export default function OrderNotFound() {
  return (
    <div className="space-y-4">
      <PageHeading
        title="That order doesn't exist"
        description="Check the address, or look for it in the list."
      />
      <Link href="/orders" className="underline underline-offset-4">
        See all orders
      </Link>
    </div>
  );
}
