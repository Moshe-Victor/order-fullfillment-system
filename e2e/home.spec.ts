import { expect, test } from "@playwright/test";

test("the home page opens and shows the menu", async ({ page }) => {
  await page.goto("/");

  await expect(
    page.getByRole("heading", { level: 1, name: "Dashboard" }),
  ).toBeVisible();

  const menu = page.getByRole("navigation", { name: "Main" });
  for (const name of [
    "Dashboard",
    "Orders",
    "Products",
    "Customers",
    "Stock",
    "Transfers",
  ]) {
    await expect(menu.getByRole("link", { name })).toBeVisible();
  }
});
