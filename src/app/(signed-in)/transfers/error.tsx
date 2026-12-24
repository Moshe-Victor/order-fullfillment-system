"use client";

import { LoadError } from "@/shared/layout/load-error";

export default function TransfersError({ retry }: { retry: () => void }) {
  return <LoadError title="Your transfers couldn't load" retry={retry} />;
}
