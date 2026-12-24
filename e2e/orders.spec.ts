import { expect, type Page, test } from "@playwright/test";

import { signIn } from "./sign-in";
import { onlyOnTemporaryDatabase } from "./temporary-database";

// Needs a connected database: see "Connect Supabase" in README.md.
async function addItem(page: Page, search: string, name: RegExp) {
  await page.getByLabel("Find an item to add").fill(search);
  await page
    .getByRole("list", { name: "Find an item to add: matches" })
    .getByRole("button", { name })
    .click();
}

function pence(text: string) {
  return Math.round(Number(text.replace(/[£,]/g, "")) * 100);
}

test("sales staff add a customer, create an order for them and edit it", async ({
  page,
}) => {
  onlyOnTemporaryDatabase();
  const stamp = Date.now();
  const name = `Test Person ${stamp}`;

  await signIn(page, "sales");
  await page.getByRole("link", { name: "Customers", exact: true }).click();
  await page.getByRole("link", { name: "Add a customer" }).click();
  await page.getByLabel("Name").fill(name);
  await page.getByLabel("Email").fill("amelia.wright@example.com");
  await page.getByLabel("Address line 1").fill("5 Test Street");
  await page.getByLabel("Town or city").fill("Leeds");
  await page.getByLabel("Postcode").fill("ls14cv");

  // An email that's taken is refused, and what was typed stays.
  await page.getByRole("button", { name: "Add customer" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toHaveText(
    "There's already a customer with that email address.",
  );
  await expect(page.getByLabel("Name")).toHaveValue(name);
  await page.getByLabel("Email").fill(`test.${stamp}@example.com`);
  await page.getByRole("button", { name: "Add customer" }).click();
  await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
  await expect(page.getByText("5 Test Street, Leeds, LS1 4CV")).toBeVisible();

  await page.getByRole("link", { name: "Create an order" }).click();
  await expect(page.getByLabel("Postcode")).toHaveValue("LS1 4CV");
  await addItem(page, "TSH-001-BLU-M", /Classic T-shirt/);
  await page.getByLabel("Quantity of Classic T-shirt, Blue, M").fill("2");
  await page.getByRole("button", { name: "Save draft order" }).click();

  await expect(
    page.getByRole("heading", { level: 1, name: /^Order \d+$/ }),
  ).toBeVisible();
  await expect(page.getByText("Draft", { exact: true })).toBeVisible();
  await expect(page.getByText(/^Created by Priya Shah on /)).toBeVisible();

  // The manager can change prices, so the sums are checked against the price shown.
  const price = pence(await page.getByRole("cell").nth(1).innerText());
  const sums = page.getByLabel("Order total").getByRole("definition");
  const total = price * 2 + 395;
  expect((await sums.allInnerTexts()).map(pence)).toEqual([
    price * 2,
    395,
    total,
    Math.round(total / 6),
  ]);

  await page.getByRole("link", { name: "Edit order" }).click();
  await page.getByLabel("Collect from shop").check();
  await page
    .getByLabel("Collect from", { exact: true })
    .selectOption("Riverside Shop");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("link", { name: "Edit order" })).toBeVisible();
  await expect(page.getByText("Riverside Shop")).toBeVisible();
  await expect(sums.nth(1)).toHaveText("Free");

  // The order is on the customer's page too.
  await page.getByRole("link", { name }).click();
  await expect(page.getByRole("row")).toHaveCount(2);
});

test("two people editing the same order can't undo each other's changes", async ({
  page,
  context,
}) => {
  onlyOnTemporaryDatabase();
  await signIn(page, "manager");
  await page.goto("/orders?search=Kwame");
  await page.getByRole("link", { name: "Order 1006" }).click();
  await page.getByRole("link", { name: "Edit order" }).click();
  const quantity = /^Quantity of .*, Grey, M$/;
  await expect(page.getByLabel(quantity)).toBeVisible();

  const second = await context.newPage();
  await second.goto(page.url());
  await second.getByLabel(quantity).fill("3");
  await second.getByRole("button", { name: "Save changes" }).click();
  await expect(second.getByRole("link", { name: "Edit order" })).toBeVisible();

  await page.getByLabel(quantity).fill("7");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "Someone else has changed this order",
  );
});

test("warehouse staff can't see or create draft orders", async ({ page }) => {
  await signIn(page, "warehouse");
  await expect(page.getByText("Nothing to pick yet.")).toBeVisible();

  await page.goto("/orders/new");
  await expect(
    page.getByRole("heading", { name: "You can't open that page" }),
  ).toBeVisible();
});

test("searching finds a customer and an order", async ({ page }) => {
  await signIn(page, "sales");
  await page.getByLabel("Search orders").fill("amelia");
  await expect(
    page.getByRole("gridcell", { name: "Amelia Wright" }).first(),
  ).toBeVisible();

  await page.getByRole("link", { name: "Customers", exact: true }).click();
  await page.getByLabel("Search customers").fill("amelia wright");
  await expect(page.getByRole("status")).toHaveText("1 customer");
});
