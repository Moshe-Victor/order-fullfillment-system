import { expect, type Page, test } from "@playwright/test";

import { signIn } from "./sign-in";
import { onlyOnTemporaryDatabase } from "./temporary-database";

// Needs a connected database: see "Connect Supabase" in README.md.
async function openProduct(page: Page, search: string, name: string) {
  await page.getByRole("link", { name: "Products", exact: true }).click();
  await page.getByLabel("Search products").fill(search);
  await page.getByRole("link", { name, exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
}

test("searching narrows the list, and going back keeps the search", async ({
  page,
}) => {
  await signIn(page, "sales");
  await page.getByRole("link", { name: "Products", exact: true }).click();
  await expect(page.getByRole("status")).toHaveText(/^\d+ products$/);

  await page.getByLabel("Search products").fill("tshirt blue");
  await expect(page.getByRole("status")).toHaveText("4 products");
  await expect(
    page.getByRole("link", { name: "Classic T-shirt" }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "Linen Shirt" })).toHaveCount(0);
  await expect(page).toHaveURL("/products?search=tshirt+blue");

  await page.getByRole("link", { name: "Classic T-shirt" }).click();
  await expect(page.getByRole("cell", { name: "TSH-001-BLU-M" })).toBeVisible();
  // Only a manager can change prices.
  await expect(page.getByRole("button", { name: "Save price" })).toHaveCount(0);

  await page.goBack();
  await expect(page.getByLabel("Search products")).toHaveValue("tshirt blue");

  await page.getByLabel("Search products").fill("spacesuit");
  await expect(page.getByText("No products match your search.")).toBeVisible();
});

test("the manager can change a price", async ({ page }) => {
  await signIn(page, "manager");
  await openProduct(page, "compact umbrella", "Compact Umbrella");

  const price = page.getByLabel("New price in pounds, including VAT");
  const save = page.getByRole("button", { name: "Save price" });
  const oldPrice = await price.inputValue();

  await price.fill("lots");
  await save.click();
  await expect(page.getByRole("main").getByRole("alert")).toHaveText(
    "Enter a price in pounds, such as 14.50.",
  );

  try {
    await price.fill("123.45");
    await save.click();
    await expect(page.getByText("£123.45", { exact: true })).toBeVisible();

    await page.getByRole("link", { name: "All products" }).click();
    await page.getByLabel("Search products").fill("compact umbrella");
    await expect(page.getByRole("gridcell", { name: "£123.45" })).toBeVisible();
  } finally {
    // Puts the old price back, so the test can run again.
    await page.getByRole("link", { name: "Compact Umbrella" }).click();
    await price.fill(oldPrice);
    await save.click();
    await expect(page.getByText(`£${oldPrice}`, { exact: true })).toBeVisible();
  }
});

test("an address for a product that doesn't exist says so", async ({
  page,
}) => {
  await signIn(page, "sales");
  await page.goto("/products/not-a-product");

  await expect(
    page.getByRole("heading", { name: "That product doesn't exist" }),
  ).toBeVisible();
});

test("the manager can add a product, which starts with no stock", async ({
  page,
}) => {
  onlyOnTemporaryDatabase();
  const name = `Test Beanie ${Date.now()}`;

  await signIn(page, "manager");
  await page.getByRole("link", { name: "Products", exact: true }).click();
  await page.getByRole("link", { name: "Add a product" }).click();

  // A name that's taken is refused, and what was typed stays.
  await page.getByLabel("Name").fill("ribbed beanie");
  await page.getByLabel("Category").selectOption("Hats");
  await page.getByLabel("Price in pounds, including VAT").fill("12.50");
  await page.getByLabel("Red").check();
  await page.getByLabel("Navy").check();
  await page.getByRole("button", { name: "Add product" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toHaveText(
    "There's already a product called ribbed beanie.",
  );
  await expect(page.getByLabel("Red")).toBeChecked();

  await page.getByLabel("Name").fill(name);
  await page.getByRole("button", { name: "Add product" }).click();
  await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
  await expect(page.getByText("£12.50", { exact: true })).toBeVisible();

  await page.getByRole("link", { name: /^HAT-\d+-NVY-ONE$/ }).click();
  // On hand, reserved, available and in transit are all 0 in all three locations.
  await expect(
    page
      .getByRole("table", { name: "Stock in each location" })
      .getByRole("cell", { name: "0", exact: true }),
  ).toHaveCount(12);
  await expect(page.getByText("It started with no stock.")).toBeVisible();
});

test("only the manager can open the page for adding a product", async ({
  page,
}) => {
  await signIn(page, "sales");
  await page.getByRole("link", { name: "Products", exact: true }).click();
  await expect(page.getByRole("status")).toHaveText(/^\d+ products$/);
  await expect(page.getByRole("link", { name: "Add a product" })).toHaveCount(
    0,
  );

  await page.goto("/products/new");
  await expect(
    page.getByRole("heading", { name: "You can't open that page" }),
  ).toBeVisible();
});
