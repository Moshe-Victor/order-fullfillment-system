import type { NextRequest } from "next/server";

import { refreshSession } from "@/infrastructure/supabase/refresh-session";

// Next.js runs this before it opens each page.
export function proxy(request: NextRequest) {
  return refreshSession(request);
}

export const config = {
  // Every address except the app's own files and pictures.
  matcher: ["/((?!_next/static|_next/image|.*\\.(?:ico|png|jpg|svg|webp)$).*)"],
};
