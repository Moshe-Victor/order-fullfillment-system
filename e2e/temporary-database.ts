import { test } from "@playwright/test";

// Skips a test that leaves something behind for good, unless the database is a temporary one on
// this computer. Stock history and products can't be deleted, so your online database is left alone.
export function onlyOnTemporaryDatabase() {
  const address = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";

  test.skip(
    !/^http:\/\/(127\.0\.0\.1|localhost):/.test(address),
    "Only runs on a temporary database.",
  );
}
