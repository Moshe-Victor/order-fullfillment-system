import type { Page } from "@playwright/test";

export type SampleUser = "sales" | "warehouse" | "manager" | "admin";

// Signs in as one of the made-up users from supabase/sample-users.sql.
export async function signIn(page: Page, user: SampleUser) {
  const password = process.env.SAMPLE_USER_PASSWORD;
  if (!password) {
    throw new Error(
      'SAMPLE_USER_PASSWORD is missing from .env.local. See "Sample users" in README.md.',
    );
  }

  await page.goto("/sign-in");
  await page.getByLabel("Email").fill(`${user}@example.com`);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.getByRole("button", { name: "Sign out" }).waitFor();
}
