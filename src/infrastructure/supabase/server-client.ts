import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import { requireSupabaseSettings } from "@/infrastructure/settings/supabase-settings";
import type { Database } from "@/infrastructure/supabase/database.types";

// Connects to Supabase from the server. Create a new one for every request, never share it.
export async function createSupabaseServerClient() {
  const { url, publishableKey } = requireSupabaseSettings();
  const cookieStore = await cookies();

  return createServerClient<Database>(url, publishableKey, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (cookiesToSet) => {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Pages can't save cookies while they are being drawn. When sign-in is built,
          // src/proxy.ts will refresh them instead.
        }
      },
    },
  });
}
