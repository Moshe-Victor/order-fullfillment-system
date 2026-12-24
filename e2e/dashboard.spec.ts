import { expect, type Page, test } from "@playwright/test";

import { signIn } from "./sign-in";

// Needs a connected database: see "Connect Supabase" in README.md. This only reads, so it's safe on
// your online database.
function card(page: Page, name: string) {
  return page.getByRole("region", { name });
}

test("the manager's dashboard links to the pages behind its numbers", async ({
  page,
}) => {
  await signIn(page, "manager");

  await expect(
    card(page, "Value of confirmed orders").getByRole("definition"),
  ).toHaveText([/^£[\d,.]+\d+ orders?$/, /^£[\d,.]+\d+ orders?$/]);
  await expect(
    card(page, "Orders at each status").getByRole("definition"),
  ).toHaveCount(7);
  await expect(card(page, "Orders held up")).toBeVisible();
  await expect(card(page, "Transfers in transit")).toBeVisible();
  await expect(card(page, "Low stock").getByRole("listitem")).toHaveText([
    /^Main Warehouse[\d,]+ low$/,
    /Shop[\d,]+ low$/,
    /Shop[\d,]+ low$/,
  ]);

  await card(page, "Low stock")
    .getByRole("link", { name: "See low stock" })
    .click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Low stock" }),
  ).toBeVisible();
});

test("sales staff are sent to Orders instead of the dashboard", async ({
  page,
}) => {
  await signIn(page, "sales");
  await page.goto("/");

  await expect(page).toHaveURL("/orders");
});
