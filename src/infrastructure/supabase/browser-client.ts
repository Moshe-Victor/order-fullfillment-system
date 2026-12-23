import { createBrowserClient } from "@supabase/ssr";

import { requireSupabaseSettings } from "@/infrastructure/settings/supabase-settings";
import type { Database } from "@/infrastructure/supabase/database.types";

// Connects to Supabase from the browser.
export function createSupabaseBrowserClient() {
  const { url, publishableKey } = requireSupabaseSettings();

  return createBrowserClient<Database>(url, publishableKey);
}
