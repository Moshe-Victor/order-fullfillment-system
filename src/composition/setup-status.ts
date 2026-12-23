import "server-only";

import { logger } from "@/infrastructure/logging/logger";
import { readSupabaseSettings } from "@/infrastructure/settings/supabase-settings";

// Lists what still needs fixing before the app can use Supabase. Empty means it's ready.
export function getSetupProblems(): string[] {
  const result = readSupabaseSettings();

  return result.ready ? [] : result.problems;
}

export function logSetupProblems() {
  const problems = getSetupProblems();

  if (problems.length > 0) {
    logger.warn(
      "Supabase isn't connected yet. The app still runs. See README.md.",
      { problems },
    );
  }
}
