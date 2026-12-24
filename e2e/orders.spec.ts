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
  await expect(page.getByText("Riverside Shop", { exact: true })).toBeVisible();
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
  // They either have confirmed orders to pick, or nothing yet.
  await expect(
    page.getByText(/^(Confirmed orders, newest first|Nothing to pick yet)/),
  ).not.toHaveCount(0);
  await expect(
    page.getByRole("gridcell", { name: "Draft", exact: true }),
  ).toHaveCount(0);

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

// The numbers for the warehouse: on hand, reserved and available.
function warehouseStock(page: Page) {
  return page
    .getByRole("table", { name: "Stock in each location" })
    .getByRole("row", { name: /^Main Warehouse/ })
    .getByRole("cell");
}

// Adds a £10 product with 3 in the warehouse, so other tests can't change its numbers.
async function addCap(page: Page, name: string) {
  await page.goto("/products/new");
  await page.getByLabel("Name").fill(name);
  await page.getByLabel("Category").selectOption("Hats");
  await page.getByLabel("Price in pounds, including VAT").fill("10.00");
  await page.getByLabel("Navy").check();
  await page.getByRole("button", { name: "Add product" }).click();
  await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
  const productAddress = page.url();

  await page.getByRole("link", { name: /-NVY-ONE$/ }).click();
  await page.getByLabel("Add", { exact: true }).check();
  await page.getByLabel("How many").fill("3");
  await page.getByLabel("Reason").selectOption("New stock arrived");
  await page.getByRole("button", { name: "Save adjustment" }).click();
  await expect(warehouseStock(page)).toHaveText([
    "Main Warehouse",
    "3",
    "0",
    "3",
  ]);

  return { productAddress, stockAddress: page.url() };
}

async function createDraft(page: Page, item: string, quantity: string) {
  await page.goto("/orders/new");
  await page.getByLabel("Find a customer").fill("amelia wright");
  await page.getByRole("button", { name: /^Amelia Wright/ }).click();
  await addItem(page, item, new RegExp(item));
  await page.getByLabel(`Quantity of ${item}, Navy, One size`).fill(quantity);
  await page.getByRole("button", { name: "Save draft order" }).click();
  await expect(
    page.getByRole("button", { name: "Confirm order" }),
  ).toBeVisible();
}

test("confirming an order sets its stock aside, and the same stock can't be promised twice", async ({
  page,
  context,
  browser,
}) => {
  onlyOnTemporaryDatabase();
  const item = `Test Cap ${Date.now()}`;

  await signIn(page, "manager");
  const { productAddress, stockAddress } = await addCap(page, item);

  // Two orders for 2 each, both open at once.
  const second = await context.newPage();
  await createDraft(page, item, "2");
  await createDraft(second, item, "2");

  await page.getByRole("button", { name: "Confirm order" }).click();
  await expect(page.getByText("Confirmed", { exact: true })).toBeVisible();
  await expect(page.getByText(/^By Grace Lewis on /)).toBeVisible();
  await expect(page.getByRole("link", { name: "Edit order" })).toHaveCount(0);

  await second.getByRole("button", { name: "Confirm order" }).click();
  await expect(second.getByRole("main").getByRole("alert")).toHaveText(
    "There isn't enough stock to confirm this order.",
  );
  await expect(second.getByText("Draft", { exact: true })).toBeVisible();
  await expect(
    second.getByRole("list", { name: "Not enough stock" }),
  ).toContainText("needs 2, and 1 available");

  // On hand stays the same, and available falls.
  await second.goto(stockAddress);
  await expect(warehouseStock(second)).toHaveText([
    "Main Warehouse",
    "3",
    "2",
    "1",
  ]);

  // A new price doesn't change the confirmed order.
  await second.goto(productAddress);
  await second.getByLabel("New price in pounds, including VAT").fill("99.00");
  await second.getByRole("button", { name: "Save price" }).click();
  await expect(second.getByText("£99.00", { exact: true })).toBeVisible();
  await page.reload();
  await expect(
    page.getByLabel("Order total").getByRole("definition"),
  ).toHaveText(["£20.00", "£3.95", "£23.95", "£3.99"]);

  // Warehouse staff can now see it, with the customer's name.
  const warehouse = await (await browser.newContext()).newPage();
  await signIn(warehouse, "warehouse");
  await warehouse.goto(page.url());
  await expect(warehouse.getByText("Amelia Wright")).toBeVisible();
  await expect(
    warehouse.getByRole("button", { name: "Confirm order" }),
  ).toHaveCount(0);
});

test("a price that changes while a draft is open has to be seen before confirming", async ({
  page,
  context,
}) => {
  onlyOnTemporaryDatabase();
  const item = `Test Visor ${Date.now()}`;

  await signIn(page, "manager");
  const { productAddress } = await addCap(page, item);
  await createDraft(page, item, "1");

  const other = await context.newPage();
  await other.goto(productAddress);
  await other.getByLabel("New price in pounds, including VAT").fill("12.00");
  await other.getByRole("button", { name: "Save price" }).click();
  await expect(other.getByText("£12.00", { exact: true })).toBeVisible();

  const total = page.getByLabel("Order total").getByRole("definition").nth(2);
  await expect(total).toHaveText("£13.95");
  await page.getByRole("button", { name: "Confirm order" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "Check the new total",
  );
  await expect(total).toHaveText("£15.95");

  await page.getByRole("button", { name: "Confirm order" }).click();
  await expect(page.getByText("Confirmed", { exact: true })).toBeVisible();
  await expect(total).toHaveText("£15.95");
});
