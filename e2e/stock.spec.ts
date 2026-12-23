import { expect, test } from "@playwright/test";

import { signIn } from "./sign-in";

// Needs a connected database: see "Connect Supabase" in README.md.
test("the stock page lists the warehouse and two shops", async ({ page }) => {
  await signIn(page, "sales");
  await page.getByRole("link", { name: "Stock" }).click();

  const locations = page.getByRole("list", { name: "Locations" });
  await expect(locations.getByRole("listitem")).toHaveText([
    /Main Warehouse/,
    /High Street Shop/,
    /Riverside Shop/,
  ]);
});
