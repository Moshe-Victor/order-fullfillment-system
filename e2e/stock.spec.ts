import { expect, type Page, test } from "@playwright/test";

import { signIn } from "./sign-in";
import { onlyOnTemporaryDatabase } from "./temporary-database";

// Needs a connected database: see "Connect Supabase" in README.md.
async function openStockItem(page: Page) {
  await page.getByRole("link", { name: "Stock", exact: true }).click();
  await page.getByLabel("Search stock").fill("TSH-001-BLU-M");
  await page.getByRole("link", { name: "Classic T-shirt, Blue, M" }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Classic T-shirt" }),
  ).toBeVisible();
}

test("the stock page shows what each location has", async ({ page }) => {
  await signIn(page, "sales");
  await page.getByRole("link", { name: "Stock", exact: true }).click();

  const locations = page.getByRole("list", { name: "Locations" });
  await expect(locations.getByRole("listitem")).toHaveText([
    /Main Warehouse/,
    /High Street Shop/,
    /Riverside Shop/,
  ]);

  await page.getByLabel("Search stock").fill("classic tshirt blue");
  await expect(page.getByRole("status")).toHaveText("6 sizes and colours");
});

test("only the manager can adjust stock", async ({ page }) => {
  await signIn(page, "warehouse");
  await openStockItem(page);

  await expect(
    page.getByRole("heading", { name: "Stock history" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Save adjustment" }),
  ).toHaveCount(0);
});

test("the manager takes 2 damaged items off and sees it in the history", async ({
  page,
}) => {
  onlyOnTemporaryDatabase();
  await signIn(page, "manager");
  await openStockItem(page);

  const warehouse = page
    .getByRole("listitem")
    .filter({ hasText: "Main Warehouse" });
  const before = Number(await warehouse.getByText(/^\d+$/).innerText());
  const quantity = page.getByLabel("How many");
  const save = page.getByRole("button", { name: "Save adjustment" });

  // More than there are is refused, and nothing changes.
  await quantity.fill(String(before + 1));
  await page.getByLabel("Reason").selectOption("Damaged");
  await save.click();
  await expect(page.getByRole("main").getByRole("alert")).toHaveText(
    `You can't take off ${before + 1}, because there are only ${before} there.`,
  );

  await quantity.fill("2");
  await page.getByLabel("Note (optional)").fill("Torn sleeves");
  await save.click();
  await expect(page.getByRole("status")).toHaveText(
    `Saved. There are now ${before - 2} there.`,
  );
  await expect(warehouse).toContainText(String(before - 2));
  await expect(quantity).toHaveValue("");

  const latest = page.getByRole("row").nth(1);
  await expect(latest).toContainText("Main Warehouse");
  await expect(latest).toContainText("−2");
  await expect(latest).toContainText("Damaged");
  await expect(latest).toContainText("Torn sleeves");
  await expect(latest).toContainText("Grace Lewis");

  // Puts them back, so the test can run again.
  await page.getByLabel("Add", { exact: true }).check();
  await quantity.fill("2");
  await page.getByLabel("Reason").selectOption("Miscounted");
  await save.click();
  await expect(page.getByRole("status")).toHaveText(
    `Saved. There are now ${before} there.`,
  );
});
