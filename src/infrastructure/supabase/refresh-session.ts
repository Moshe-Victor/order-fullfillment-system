import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";

import { readSupabaseSettings } from "@/infrastructure/settings/supabase-settings";

// Renews the sign-in cookie before it runs out, so people aren't signed out while they work.
// This doesn't decide who can see what: each page does that.
export async function refreshSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const result = readSupabaseSettings();
  if (!result.ready) return response;

  const { url, publishableKey } = result.settings;
  const supabase = createServerClient(url, publishableKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (cookiesToSet, headers) => {
        // The new cookie goes to the page being opened, and back to the browser.
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
        for (const [name, value] of Object.entries(headers)) {
          response.headers.set(name, value);
        }
      },
    },
  });

  await supabase.auth.getClaims();

  return response;
}
