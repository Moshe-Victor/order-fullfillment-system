import { type Browser, expect, type Page, test } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";

import { type SampleUser, signIn } from "./sign-in";
import { onlyOnTemporaryDatabase } from "./temporary-database";

// Needs a connected database: see "Connect Supabase" in README.md.
const warehouseName = "Main Warehouse";
const shopName = "High Street Shop";

function status(page: Page) {
  return page.getByRole("main").locator("dl").first().locator("dd").first();
}

// On hand, reserved, available, in transit and the low-stock level.
async function expectStock(page: Page, location: string, numbers: number[]) {
  await expect(
    page
      .getByRole("table", { name: "Stock in each location" })
      .getByRole("row", { name: new RegExp(`^${location}`) })
      .getByRole("cell"),
  ).toHaveText([location, ...numbers.map(String)]);
}

async function openAs(browser: Browser, user: SampleUser, address: string) {
  const page = await (await browser.newContext()).newPage();
  await signIn(page, user);
  await page.goto(address);

  return page;
}

// Adds a product with some in the warehouse, so other tests can't change its numbers.
async function addProduct(page: Page, name: string, quantity: number) {
  await page.goto("/products/new");
  await page.getByLabel("Name").fill(name);
  await page.getByLabel("Category").selectOption("Hats");
  await page.getByLabel("Price in pounds, including VAT").fill("10.00");
  await page.getByLabel("Navy").check();
  await page.getByRole("button", { name: "Add product" }).click();
  await page.getByRole("link", { name: /-NVY-ONE$/ }).click();
  await page.getByLabel("Add", { exact: true }).check();
  await page.getByLabel("How many").fill(String(quantity));
  await page.getByLabel("Reason").selectOption("New stock arrived");
  await page.getByRole("button", { name: "Save adjustment" }).click();
  await expectStock(page, warehouseName, [quantity, 0, quantity, 0, 10]);

  return page.url();
}

async function requestTransfer(page: Page, item: string, quantity: number) {
  await page.goto("/transfers/new");
  await page.getByLabel("To", { exact: true }).selectOption(shopName);
  await page.getByLabel("Reason").selectOption("Shop running low");
  await page.getByLabel("Find an item to add").fill(item);
  await page.getByRole("button", { name: new RegExp(item) }).click();
  await page
    .getByLabel(`Quantity of ${item}, Navy, One size`)
    .fill(String(quantity));
  await page.getByRole("button", { name: "Request transfer" }).click();
}

test("5 items go from the warehouse to a shop, starting from the low-stock list", async ({
  page,
  browser,
}) => {
  onlyOnTemporaryDatabase();
  const item = `Test Trilby ${Date.now()}`;

  await signIn(page, "manager");
  const stockAddress = await addProduct(page, item, 20);

  // The shop has none, so the item is on its low-stock list. The warehouse has plenty.
  await page.goto("/stock/low");
  await page.getByLabel("Search low stock").fill(item);
  await expect(page.getByRole("status")).toHaveText("2 running low");
  await page.getByLabel("Location", { exact: true }).selectOption(shopName);
  await expect(page.getByRole("status")).toHaveText("1 running low");
  await page
    .getByRole("link", {
      name: `Request ${item}, Navy, One size for ${shopName}`,
    })
    .click();

  await expect(page.getByLabel("From", { exact: true })).toHaveValue(/.+/);
  await page.getByLabel(`Quantity of ${item}, Navy, One size`).fill("21");
  await page.getByRole("button", { name: "Request transfer" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "There isn't enough available",
  );
  await page.getByLabel(`Quantity of ${item}, Navy, One size`).fill("5");
  await page.getByRole("button", { name: "Request transfer" }).click();
  await expect(status(page)).toHaveText("Requested");
  const transferAddress = page.url();

  // Requested: set aside, but still in the warehouse.
  await page.goto(stockAddress);
  await expectStock(page, warehouseName, [20, 5, 15, 0, 10]);
  await expectStock(page, shopName, [0, 0, 0, 0, 3]);

  // Tom Baker works at the warehouse, so he sends it but can't receive it at the shop.
  const warehouse = await openAs(browser, "warehouse", transferAddress);
  await warehouse.getByRole("button", { name: "Mark as sent" }).click();
  await expect(status(warehouse)).toHaveText("Sent");
  await expect(
    warehouse.getByText(
      `Staff at ${shopName} count the items when they arrive.`,
    ),
  ).toBeVisible();
  await expect(
    warehouse.getByRole("button", { name: /Mark as|Cancel/ }),
  ).toHaveCount(0);

  await page.reload();
  await expectStock(page, warehouseName, [15, 0, 15, 0, 10]);
  await expectStock(page, shopName, [0, 0, 0, 5, 3]);

  await page.goto(transferAddress);
  await page
    .getByLabel(`How many arrived of ${item}, Navy, One size`)
    .fill("5");
  await page.getByRole("button", { name: "Mark as received" }).click();
  await expect(status(page)).toHaveText("Received");
  await expect(
    page.getByRole("list", { name: "Transfer history" }).getByRole("listitem"),
  ).toHaveText([
    /^RequestedGrace Lewis, /,
    /^SentTom Baker, /,
    /^ReceivedGrace Lewis, /,
  ]);

  await page.goto(stockAddress);
  await expectStock(page, warehouseName, [15, 0, 15, 0, 10]);
  await expectStock(page, shopName, [5, 0, 5, 0, 3]);
  await expect(
    page.getByRole("row", { name: /Sent to another location/ }),
  ).toHaveText(/−515Sent to another locationTransfer \d+Tom Baker$/);
  await expect(
    page.getByRole("row", { name: /Arrived from another location/ }),
  ).toHaveText(/\+55Arrived from another locationTransfer \d+Grace Lewis$/);

  // The manager raises the shop's level to 5, so it's low again.
  await page.getByLabel("Where").selectOption(shopName);
  await page.getByLabel("New level").fill("5");
  await page.getByRole("button", { name: "Save level" }).click();
  await expect(page.getByRole("status")).toHaveText(
    "Saved. It's now low at 5.",
  );
  await expectStock(page, shopName, [5, 0, 5, 0, 5]);
});

test("the manager is told when fewer arrive than were sent", async ({
  page,
  browser,
}) => {
  onlyOnTemporaryDatabase();
  const item = `Test Bowler ${Date.now()}`;

  await signIn(page, "manager");
  const stockAddress = await addProduct(page, item, 6);
  await requestTransfer(page, item, 6);
  await page.getByRole("button", { name: "Mark as sent" }).click();
  await page
    .getByLabel(`How many arrived of ${item}, Navy, One size`)
    .fill("4");
  await page.getByRole("button", { name: "Mark as received" }).click();
  await expect(status(page)).toHaveText("Received, 2 missing");
  const transferAddress = page.url();
  const name = await page.getByRole("heading", { level: 1 }).innerText();

  const flag = page
    .getByRole("region", { name: "Missing items" })
    .getByRole("listitem")
    .filter({ hasText: `${name}:` });
  await page.goto("/transfers");
  await expect(flag).toContainText("2 missing");

  // Warehouse staff aren't asked to look into it.
  const warehouse = await openAs(browser, "warehouse", transferAddress);
  await expect(warehouse.getByText(/The manager has been told/)).toBeVisible();
  await warehouse.goto("/transfers");
  await expect(
    warehouse.getByRole("heading", { level: 1, name: "Transfers" }),
  ).toBeVisible();
  await expect(
    warehouse.getByRole("region", { name: "Missing items" }),
  ).toHaveCount(0);

  await flag.getByRole("link").click();
  await page.getByRole("button", { name: "Mark as checked" }).click();
  await expect(
    page.getByRole("list", { name: "Transfer history" }).getByRole("listitem"),
  ).toHaveCount(4);
  await page.goto("/transfers");
  await expect(page.getByLabel("Search transfers")).toBeVisible();
  await expect(flag).toHaveCount(0);

  await page.goto(stockAddress);
  await expectStock(page, warehouseName, [0, 0, 0, 0, 10]);
  await expectStock(page, shopName, [4, 0, 4, 0, 3]);
});

test("a transfer can be cancelled until it's sent, which frees its stock", async ({
  page,
  context,
}) => {
  onlyOnTemporaryDatabase();
  const item = `Test Panama ${Date.now()}`;

  await signIn(page, "manager");
  const stockAddress = await addProduct(page, item, 4);
  await requestTransfer(page, item, 4);
  await expect(status(page)).toHaveText("Requested");
  const outOfDate = await context.newPage();
  await outOfDate.goto(page.url());

  await page.getByRole("button", { name: "Cancel transfer" }).click();
  await page.getByRole("button", { name: "Yes, cancel this transfer" }).click();
  await expect(status(page)).toHaveText("Cancelled");
  const transferAddress = page.url();
  const number = (
    await page.getByRole("heading", { level: 1 }).innerText()
  ).replace("Transfer ", "");

  // In the list, clicking anywhere on its row opens it, and so does its link.
  await page.goto(`/transfers?search=${number}`);
  await page.getByRole("gridcell", { name: "Cancelled" }).click();
  await expect(page).toHaveURL(transferAddress);
  await page.goto(`/transfers?search=${number}`);
  await page.getByRole("link", { name: `Open transfer ${number}` }).click();
  await expect(page).toHaveURL(transferAddress);

  await outOfDate.getByRole("button", { name: "Mark as sent" }).click();
  await expect(status(outOfDate)).toHaveText("Cancelled");

  await page.goto(stockAddress);
  await expectStock(page, warehouseName, [4, 0, 4, 0, 10]);
});

test("sales staff see the low-stock list but can't open transfers", async ({
  page,
}) => {
  await signIn(page, "sales");
  await page.getByRole("link", { name: "Stock", exact: true }).click();
  await page.getByRole("link", { name: "See low stock" }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Low stock" }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: /^Request / })).toHaveCount(0);

  await page.goto("/transfers");
  await expect(
    page.getByRole("heading", { name: "You can't open that page" }),
  ).toBeVisible();
});

async function connect(user: SampleUser) {
  const client = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    { auth: { persistSession: false } },
  );
  await client.auth.signInWithPassword({
    email: `${user}@example.com`,
    password: process.env.SAMPLE_USER_PASSWORD!,
  });

  return client;
}

// The screens hide what people can't do. This checks that the database refuses it too.
test("the database refuses other people's steps, and never promises the same stock twice", async ({
  page,
}) => {
  onlyOnTemporaryDatabase();
  await signIn(page, "manager");
  const stockAddress = await addProduct(page, `Test Boater ${Date.now()}`, 3);
  const variantId = stockAddress.split("/").at(-1)!;

  const [manager, warehouse, sales] = await Promise.all([
    connect("manager"),
    connect("warehouse"),
    connect("sales"),
  ]);
  const { data: locations } = await manager.from("locations").select();
  const idOf = (name: string) =>
    locations!.find((location) => location.name === name)!.id as string;

  async function request(
    client: typeof manager,
    from: string,
    to: string,
    quantity: number,
  ) {
    const id = crypto.randomUUID();
    const { error } = await client.rpc("request_transfer", {
      id,
      from_location_id: idOf(from),
      to_location_id: idOf(to),
      reason: "shop-running-low",
      items: [{ variant_id: variantId, quantity }],
    });

    return error ? null : id;
  }
  async function change(client: typeof manager, id: string, status: string) {
    const { data } = await client
      .from("transfers")
      .update({ status })
      .eq("id", id)
      .select("id");

    return data?.length ? "changed" : "refused";
  }

  expect(await request(sales, warehouseName, shopName, 1)).toBeNull();
  // Tom Baker doesn't work at either shop.
  expect(await request(warehouse, shopName, "Riverside Shop", 1)).toBeNull();

  // Two requests at the same moment for 2 of the 3.
  const both = await Promise.all([
    request(manager, warehouseName, shopName, 2),
    request(warehouse, warehouseName, "Riverside Shop", 2),
  ]);
  const accepted = both.filter((id) => id !== null);
  expect(accepted).toHaveLength(1);
  const [id] = accepted;

  expect(await change(sales, id, "sent")).toBe("refused");
  expect(await change(manager, id, "received")).toBe("refused");
  expect(await change(warehouse, id, "sent")).toBe("changed");
  expect(await change(manager, id, "cancelled")).toBe("refused");

  // He sent it, but it arrives where someone else works.
  const counted = { id, items: [{ variant_id: variantId, quantity: 2 }] };
  expect((await warehouse.rpc("receive_transfer", counted)).data).toBe(false);

  // Received twice at the same moment, it's only added once.
  const received = await Promise.all([
    manager.rpc("receive_transfer", counted),
    manager.rpc("receive_transfer", counted),
  ]);
  expect(received.map(({ data }) => data).sort()).toEqual([false, true]);

  const { data: levels } = await manager
    .from("stock_levels")
    .select("on_hand, reserved, requested, in_transit")
    .eq("variant_id", variantId)
    .order("on_hand");
  const nothingWaiting = { reserved: 0, requested: 0, in_transit: 0 };
  expect(levels).toEqual([
    { on_hand: 0, ...nothingWaiting },
    { on_hand: 1, ...nothingWaiting },
    { on_hand: 2, ...nothingWaiting },
  ]);

  // Only a manager can change a low-stock level, and nobody can change the other numbers.
  const { data: byStaff } = await warehouse
    .from("stock_levels")
    .update({ low_stock_level: 1 })
    .eq("variant_id", variantId)
    .select("variant_id");
  expect(byStaff).toEqual([]);
  const { error: byManager } = await manager
    .from("stock_levels")
    .update({ on_hand: 100 })
    .eq("variant_id", variantId);
  expect(byManager).not.toBeNull();
});
