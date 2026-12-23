import { z } from "zod";

const settingsSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.url({
    protocol: /^https?$/,
    error: "NEXT_PUBLIC_SUPABASE_URL is missing or isn't a web address",
  }),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z
    .string({ error: "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY is missing" })
    .min(1, "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY is missing")
    // NEXT_PUBLIC_ values are sent to the browser, so a secret key must never be used here.
    .refine((key) => !key.startsWith("sb_secret_"), {
      error:
        "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY holds a secret key. Use the publishable key instead",
    }),
});

export interface SupabaseSettings {
  url: string;
  publishableKey: string;
}

export type SupabaseSettingsResult =
  | { ready: true; settings: SupabaseSettings }
  | { ready: false; problems: string[] };

// Checks the settings without stopping the app, so it can start before Supabase is set up.
export function readSupabaseSettings(): SupabaseSettingsResult {
  // Next.js only fills these in for the browser when each full name is written out like this.
  const result = settingsSchema.safeParse({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  });

  if (!result.success) {
    return {
      ready: false,
      problems: result.error.issues.map((issue) => issue.message),
    };
  }

  return {
    ready: true,
    settings: {
      url: result.data.NEXT_PUBLIC_SUPABASE_URL,
      publishableKey: result.data.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    },
  };
}

// For code that can't work without Supabase.
export function requireSupabaseSettings(): SupabaseSettings {
  const result = readSupabaseSettings();

  if (!result.ready) {
    throw new Error(
      `Supabase isn't set up. ${result.problems.join(". ")}. See "Connect Supabase" in README.md.`,
    );
  }

  return result.settings;
}
