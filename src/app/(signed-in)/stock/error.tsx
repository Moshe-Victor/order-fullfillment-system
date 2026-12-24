"use client";

import { LoadError } from "@/shared/layout/load-error";

export default function StockError({ retry }: { retry: () => void }) {
  return <LoadError title="Your stock couldn't load" retry={retry} />;
}
