"use client";

import { LoadError } from "@/shared/layout/load-error";

export default function ProductsError({ retry }: { retry: () => void }) {
  return <LoadError title="Your products couldn't load" retry={retry} />;
}
