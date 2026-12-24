"use client";

import { LoadError } from "@/shared/layout/load-error";

export default function UsersError({ retry }: { retry: () => void }) {
  return <LoadError title="Your users couldn't load" retry={retry} />;
}
