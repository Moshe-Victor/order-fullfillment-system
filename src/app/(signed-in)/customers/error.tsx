"use client";

import { LoadError } from "@/shared/layout/load-error";

export default function CustomersError({ retry }: { retry: () => void }) {
  return <LoadError title="Your customers couldn't load" retry={retry} />;
}
