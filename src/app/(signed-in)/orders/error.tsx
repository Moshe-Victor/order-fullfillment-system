"use client";

import { LoadError } from "@/shared/layout/load-error";

export default function OrdersError({ retry }: { retry: () => void }) {
  return <LoadError title="Your orders couldn't load" retry={retry} />;
}
