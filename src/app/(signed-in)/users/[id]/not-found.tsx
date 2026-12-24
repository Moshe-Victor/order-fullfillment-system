import Link from "next/link";

import { PageHeading } from "@/shared/layout/page-heading";

export default function UserNotFound() {
  return (
    <div className="space-y-4">
      <PageHeading
        title="That user doesn't exist"
        description="Check the address, or look for them in the list."
      />
      <Link href="/users" className="underline underline-offset-4">
        See all users
      </Link>
    </div>
  );
}
