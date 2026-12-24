"use client";

import { LoadError } from "@/shared/layout/load-error";

export default function DashboardError({ retry }: { retry: () => void }) {
  return <LoadError title="Your dashboard couldn't load" retry={retry} />;
}
