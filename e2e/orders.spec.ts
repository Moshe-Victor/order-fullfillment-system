import { expect, type Page, test } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";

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
    page.getByText(/^(Newest first|Nothing to pick yet)/),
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

function status(page: Page) {
  return page.getByRole("main").locator("dl").first().locator("dd").first();
}

function history(page: Page) {
  return page
    .getByRole("list", { name: "Order history" })
    .getByRole("listitem");
}

async function press(page: Page, button: string, newStatus: string) {
  await page.getByRole("button", { name: button }).click();
  await expect(status(page)).toHaveText(newStatus);
}

// The numbers for the warehouse: on hand, reserved and available.
function warehouseStock(page: Page) {
  return stockAt(page, "Main Warehouse");
}

function stockAt(page: Page, location: string) {
  return (
    page
      .getByRole("table", { name: "Stock in each location" })
      .getByRole("row", { name: new RegExp(`^${location}`) })
      // The last two, in transit and the low-stock level, are for transfers.
      .locator("td:nth-child(-n + 4)")
  );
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
  await expect(status(page)).toHaveText("Confirmed");
  await expect(history(page).last()).toHaveText(/^ConfirmedGrace Lewis, /);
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
  await expect(status(page)).toHaveText("Confirmed");
  await expect(total).toHaveText("£15.95");
});

test("a delivery goes from picking to delivered, and its stock leaves when it's dispatched", async ({
  page,
  browser,
}) => {
  onlyOnTemporaryDatabase();
  const item = `Test Beanie ${Date.now()}`;

  await signIn(page, "manager");
  const { stockAddress } = await addCap(page, item);
  await createDraft(page, item, "2");
  await press(page, "Confirm order", "Confirmed");

  // Sales staff can follow the order, but not move it on or cancel it.
  const sales = await (await browser.newContext()).newPage();
  await signIn(sales, "sales");
  await sales.goto(page.url());
  await expect(status(sales)).toHaveText("Confirmed");
  await expect(
    sales.getByRole("button", { name: /Start picking|Cancel order/ }),
  ).toHaveCount(0);

  const warehouse = await (await browser.newContext()).newPage();
  await signIn(warehouse, "warehouse");
  await warehouse.goto(page.url());
  await expect(
    warehouse.getByRole("button", { name: "Cancel order" }),
  ).toHaveCount(0);
  await press(warehouse, "Start picking", "Picking");

  // The manager's page is out of date, so it's refused rather than moving the order twice.
  await page.getByRole("button", { name: "Start picking" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "Someone else has changed this order",
  );
  await expect(status(page)).toHaveText("Picking");

  await press(warehouse, "Mark as packed", "Packed");
  await page.goto(stockAddress);
  await expect(warehouseStock(page)).toHaveText([
    "Main Warehouse",
    "3",
    "2",
    "1",
  ]);

  await press(warehouse, "Mark as dispatched", "Dispatched");
  await page.reload();
  await expect(warehouseStock(page)).toHaveText([
    "Main Warehouse",
    "1",
    "0",
    "1",
  ]);
  await expect(
    page.getByRole("row", { name: /Sent to a customer/ }),
  ).toHaveText(/−21Sent to a customerOrder \d+Tom Baker$/);

  await press(warehouse, "Mark as delivered", "Delivered");
  await expect(history(warehouse)).toHaveText([
    /^CreatedGrace Lewis, /,
    /^ConfirmedGrace Lewis, /,
    /^PickingTom Baker, /,
    /^PackedTom Baker, /,
    /^DispatchedTom Baker, /,
    /^DeliveredTom Baker, /,
  ]);

  // Delivered: nothing left to do, and too late to cancel.
  await page.goto(warehouse.url());
  await expect(status(page)).toHaveText("Delivered");
  await expect(
    page.getByRole("button", { name: /^Mark as|Cancel order/ }),
  ).toHaveCount(0);
});

test("a shop collection skips dispatched, and other locations' staff can't move it on", async ({
  page,
  browser,
}) => {
  onlyOnTemporaryDatabase();
  const item = `Test Bobble Hat ${Date.now()}`;
  const shop = "High Street Shop";

  await signIn(page, "manager");
  const { stockAddress } = await addCap(page, item);
  await page.getByLabel("Add", { exact: true }).check();
  await page.getByLabel("Location", { exact: true }).selectOption(shop);
  await page.getByLabel("How many").fill("4");
  await page.getByLabel("Reason").selectOption("New stock arrived");
  await page.getByRole("button", { name: "Save adjustment" }).click();
  await expect(stockAt(page, shop)).toHaveText([shop, "4", "0", "4"]);

  await createDraft(page, item, "3");
  await page.getByRole("link", { name: "Edit order" }).click();
  await page.getByLabel("Collect from shop").check();
  await page.getByLabel("Collect from", { exact: true }).selectOption(shop);
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("link", { name: "Edit order" })).toBeVisible();
  await press(page, "Confirm order", "Confirmed");

  // Tom Baker works at the warehouse.
  const warehouse = await (await browser.newContext()).newPage();
  await signIn(warehouse, "warehouse");
  await warehouse.goto(page.url());
  await expect(
    warehouse.getByText(`Staff at ${shop} look after this order.`),
  ).toBeVisible();
  await expect(
    warehouse.getByRole("button", { name: "Start picking" }),
  ).toHaveCount(0);

  await press(page, "Start picking", "Picking");
  await press(page, "Mark as ready to collect", "Ready to collect");
  const orderAddress = page.url();
  await page.goto(stockAddress);
  await expect(stockAt(page, shop)).toHaveText([shop, "4", "3", "1"]);

  await page.goto(orderAddress);
  await press(page, "Mark as collected", "Collected");
  await page.goto(stockAddress);
  await expect(stockAt(page, shop)).toHaveText([shop, "1", "0", "1"]);
  await expect(warehouseStock(page)).toHaveText([
    "Main Warehouse",
    "3",
    "0",
    "3",
  ]);
  await expect(
    page.getByRole("row", { name: /Collected by a customer/ }),
  ).toBeVisible();
});

test("the manager cancels a packed order, which frees its stock", async ({
  page,
}) => {
  onlyOnTemporaryDatabase();
  const item = `Test Beret ${Date.now()}`;

  await signIn(page, "manager");
  const { stockAddress } = await addCap(page, item);
  await createDraft(page, item, "3");
  await press(page, "Confirm order", "Confirmed");
  await press(page, "Start picking", "Picking");
  await press(page, "Mark as packed", "Packed");

  await page.getByRole("button", { name: "Cancel order" }).click();
  await press(page, "Yes, cancel this order", "Cancelled");
  await expect(history(page).last()).toHaveText(/^CancelledGrace Lewis, /);
  await expect(page.getByRole("button", { name: /^Mark as/ })).toHaveCount(0);

  await page.goto(stockAddress);
  await expect(warehouseStock(page)).toHaveText([
    "Main Warehouse",
    "3",
    "0",
    "3",
  ]);

  // A draft has no stock to free, but can be cancelled too.
  await createDraft(page, item, "3");
  await page.getByRole("button", { name: "Cancel order" }).click();
  await press(page, "Yes, cancel this order", "Cancelled");
  await expect(page.getByRole("link", { name: "Edit order" })).toHaveCount(0);
});

// The screens hide what people can't do. This checks that the database refuses it too.
test("the database refuses steps that skip ahead or belong to someone else", async ({
  page,
}) => {
  onlyOnTemporaryDatabase();
  const item = `Test Fedora ${Date.now()}`;

  await signIn(page, "manager");
  await addCap(page, item);
  await createDraft(page, item, "1");
  await press(page, "Confirm order", "Confirmed");
  const id = page.url().split("/").at(-1)!;

  async function update(
    user: string,
    change: { status?: string; method?: string },
  ) {
    const client = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
      { auth: { persistSession: false } },
    );
    await client.auth.signInWithPassword({
      email: `${user}@example.com`,
      password: process.env.SAMPLE_USER_PASSWORD!,
    });
    const { data } = await client
      .from("orders")
      .update(change)
      .eq("id", id)
      .select("status");

    return data?.length ? "changed" : "refused";
  }

  expect(await update("warehouse", { status: "dispatched" })).toBe("refused");
  expect(await update("warehouse", { status: "cancelled" })).toBe("refused");
  expect(await update("sales", { status: "picking" })).toBe("refused");
  expect(await update("sales", { status: "cancelled" })).toBe("refused");
  expect(await update("manager", { status: "draft" })).toBe("refused");
  expect(
    await update("manager", { status: "picking", method: "collection" }),
  ).toBe("refused");
  expect(await update("warehouse", { status: "picking" })).toBe("changed");
});
