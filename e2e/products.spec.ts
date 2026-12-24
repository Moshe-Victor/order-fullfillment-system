import { expect, type Page, test } from "@playwright/test";

import { signIn } from "./sign-in";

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
  await expect(page.getByRole("status")).toHaveText("200 products");

  await page.getByLabel("Search products").fill("tshirt blue");
  await expect(page.getByRole("status")).not.toHaveText("200 products");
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
