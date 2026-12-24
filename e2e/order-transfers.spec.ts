import { type Browser, expect, type Page, test } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";

import { type SampleUser, signIn } from "./sign-in";
import { onlyOnTemporaryDatabase } from "./temporary-database";

// Orders whose items are at another location. Needs a connected database: see "Connect Supabase" in
// README.md.
const warehouseName = "Main Warehouse";
const shopName = "High Street Shop";
const otherShopName = "Riverside Shop";

function status(page: Page) {
  return page.getByRole("main").locator("dl").first().locator("dd").first();
}

function transfers(page: Page) {
  return page
    .getByRole("list", { name: "Transfers for this order" })
    .getByRole("listitem");
}

// On hand, reserved, available and in transit.
async function expectStock(page: Page, location: string, numbers: number[]) {
  await expect(
    page
      .getByRole("table", { name: "Stock in each location" })
      .getByRole("row", { name: new RegExp(`^${location}`) })
      .locator("td:nth-child(-n + 5)"),
  ).toHaveText([location, ...numbers.map(String)]);
}

async function press(page: Page, button: string, newStatus: string) {
  await page.getByRole("button", { name: button }).click();
  await expect(status(page)).toHaveText(newStatus);
}

async function openAs(browser: Browser, user: SampleUser, address: string) {
  const page = await (await browser.newContext()).newPage();
  await signIn(page, user);
  await page.goto(address);

  return page;
}

// Adds a £10 product with some in each location, so other tests can't change its numbers.
async function addProduct(
  page: Page,
  name: string,
  stock: Record<string, number>,
) {
  await page.goto("/products/new");
  await page.getByLabel("Name").fill(name);
  await page.getByLabel("Category").selectOption("Hats");
  await page.getByLabel("Price in pounds, including VAT").fill("10.00");
  await page.getByLabel("Navy").check();
  await page.getByRole("button", { name: "Add product" }).click();
  await page.getByRole("link", { name: /-NVY-ONE$/ }).click();
  for (const [location, quantity] of Object.entries(stock)) {
    await page.getByLabel("Add", { exact: true }).check();
    await page.getByLabel("Location", { exact: true }).selectOption(location);
    await page.getByLabel("How many").fill(String(quantity));
    await page.getByLabel("Reason").selectOption("New stock arrived");
    await page.getByRole("button", { name: "Save adjustment" }).click();
    await expectStock(page, location, [quantity, 0, quantity, 0]);
  }

  return page.url();
}

// Creates and opens a draft to collect from the shop.
async function createCollection(page: Page, item: string, quantity: number) {
  await page.goto("/orders/new");
  await page.getByLabel("Find a customer").fill("amelia wright");
  await page.getByRole("button", { name: /^Amelia Wright/ }).click();
  await page.getByLabel("Collect from shop").check();
  await page.getByLabel("Collect from", { exact: true }).selectOption(shopName);
  await page.getByLabel("Find an item to add").fill(item);
  await page.getByRole("button", { name: new RegExp(item) }).click();
  await page
    .getByLabel(`Quantity of ${item}, Navy, One size`)
    .fill(String(quantity));
  await page.getByRole("button", { name: "Save draft order" }).click();
  await expect(page.getByRole("link", { name: "Edit order" })).toBeVisible();
}

// Receives a transfer that has been sent, then goes back to the order.
async function receive(page: Page, name: string, item: string, count: number) {
  const orderAddress = page.url();
  await page.getByRole("link", { name }).click();
  await page
    .getByLabel(`How many arrived of ${item}, Navy, One size`)
    .fill(String(count));
  await page.getByRole("button", { name: "Mark as received" }).click();
  await expect(status(page)).toHaveText(/^Received/);
  await page.goto(orderAddress);
}

test("an item is ordered for collection from a shop that doesn't have it", async ({
  page,
  browser,
}) => {
  onlyOnTemporaryDatabase();
  const item = `Test Boonie ${Date.now()}`;

  await signIn(page, "manager");
  const stockAddress = await addProduct(page, item, {
    [warehouseName]: 5,
    [shopName]: 1,
  });

  // Sales staff see where it'll come from before they confirm.
  const sales = await openAs(browser, "sales", "/orders");
  await createCollection(sales, item, 3);
  await expect(
    sales.getByRole("list", { name: "Coming from other locations" }),
  ).toHaveText(`2 × ${item}, Navy, One size, from ${warehouseName}`);
  await press(sales, "Confirm order", "Waiting for stock");
  await expect(transfers(sales)).toHaveText(
    /^Transfer \d+: 2 items from Main Warehouse\s*Requested$/,
  );
  await expect(transfers(sales).getByRole("link")).toHaveCount(0);
  const orderAddress = sales.url();

  // Set aside in both places.
  await page.goto(stockAddress);
  await expectStock(page, warehouseName, [5, 2, 3, 0]);
  await expectStock(page, shopName, [1, 1, 0, 0]);

  // Picking can't start yet, even for the manager.
  await page.goto(orderAddress);
  await expect(page.getByText(/picking can start once/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Start picking" })).toHaveCount(
    0,
  );

  const warehouse = await openAs(browser, "warehouse", orderAddress);
  await transfers(warehouse).getByRole("link").click();
  await expect(warehouse.getByText("Customer collection")).toBeVisible();
  await expect(
    warehouse.getByRole("link", { name: /^Order \d+$/ }),
  ).toBeVisible();
  await press(warehouse, "Mark as sent", "Sent");

  await page.reload();
  await expect(transfers(page)).toContainText("On its way");
  const transferName = await transfers(page).getByRole("link").innerText();

  // The manager's dashboard shows both while they wait.
  const orderName = await page.getByRole("heading", { level: 1 }).innerText();
  await page.goto("/");
  await expect(
    page
      .getByRole("region", { name: "Orders held up" })
      .getByRole("listitem")
      .filter({ hasText: orderName }),
  ).toContainText("Waiting for stock");
  await expect(
    page
      .getByRole("region", { name: "Transfers in transit" })
      .getByRole("link", { name: transferName }),
  ).toBeVisible();
  await page.goto(orderAddress);
  await receive(page, transferName, item, 2);

  // It arrived, and nobody else can take it.
  await expect(status(page)).toHaveText("Confirmed");
  await page.goto(stockAddress);
  await expectStock(page, warehouseName, [3, 0, 3, 0]);
  await expectStock(page, shopName, [3, 3, 0, 0]);

  await page.goto(orderAddress);
  await press(page, "Start picking", "Picking");
  await press(page, "Mark as ready to collect", "Ready to collect");
  await press(page, "Mark as collected", "Collected");
  await page.goto(stockAddress);
  await expectStock(page, shopName, [0, 0, 0, 0]);
});

test("when fewer arrive, the manager gets the rest from somewhere else, and cancelling frees everything", async ({
  page,
}) => {
  onlyOnTemporaryDatabase();
  const item = `Test Deerstalker ${Date.now()}`;

  await signIn(page, "manager");
  const stockAddress = await addProduct(page, item, {
    [warehouseName]: 2,
    [otherShopName]: 4,
  });
  await createCollection(page, item, 2);
  await press(page, "Confirm order", "Waiting for stock");
  const orderAddress = page.url();
  const orderName = await page.getByRole("heading", { level: 1 }).innerText();

  await transfers(page).getByRole("link").click();
  await press(page, "Mark as sent", "Sent");
  await page.goto(orderAddress);
  await receive(
    page,
    await transfers(page).getByRole("link").innerText(),
    item,
    1,
  );
  await expect(status(page)).toHaveText("Items missing");
  await expect(transfers(page)).toContainText("Arrived, 1 missing");

  // The Orders page tells the manager.
  await page.goto("/orders");
  await page
    .getByRole("region", { name: "Orders with missing items" })
    .getByRole("link", { name: orderName, exact: true })
    .click();
  await page
    .getByLabel(`Where to get ${item}, Navy, One size`)
    .selectOption({ label: `${otherShopName} (4 available)` });
  await press(page, "Get the missing items", "Waiting for stock");
  await expect(transfers(page)).toHaveCount(2);
  await expect(
    page.getByRole("list", { name: "Order history" }).getByRole("listitem"),
  ).toHaveText([
    /^Created/,
    /^Confirmed/,
    /^Missing items replacedGrace Lewis/,
  ]);

  await page.goto(stockAddress);
  await expectStock(page, shopName, [1, 1, 0, 0]);
  await expectStock(page, otherShopName, [4, 1, 3, 0]);

  // Cancelling the order cancels the transfer that hasn't been sent.
  await page.goto(orderAddress);
  await page.getByRole("button", { name: "Cancel order" }).click();
  await press(page, "Yes, cancel this order", "Cancelled");
  await expect(transfers(page).last()).toContainText("Cancelled");
  await page.goto(stockAddress);
  await expectStock(page, warehouseName, [0, 0, 0, 0]);
  await expectStock(page, shopName, [1, 0, 1, 0]);
  await expectStock(page, otherShopName, [4, 0, 4, 0]);
});

test("a transfer that was sent before its order was cancelled arrives as ordinary stock", async ({
  page,
}) => {
  onlyOnTemporaryDatabase();
  const item = `Test Fez ${Date.now()}`;

  await signIn(page, "manager");
  const stockAddress = await addProduct(page, item, { [warehouseName]: 2 });
  await createCollection(page, item, 2);
  await press(page, "Confirm order", "Waiting for stock");
  const orderAddress = page.url();
  await transfers(page).getByRole("link").click();
  await press(page, "Mark as sent", "Sent");

  await page.goto(orderAddress);
  await page.getByRole("button", { name: "Cancel order" }).click();
  await press(page, "Yes, cancel this order", "Cancelled");
  await expect(transfers(page)).toContainText("On its way");
  await receive(
    page,
    await transfers(page).getByRole("link").innerText(),
    item,
    2,
  );

  await expect(status(page)).toHaveText("Cancelled");
  await page.goto(stockAddress);
  await expectStock(page, shopName, [2, 0, 2, 0]);
});

test("staff report an item they can't find, and the manager replaces it", async ({
  page,
  browser,
}) => {
  onlyOnTemporaryDatabase();
  const item = `Test Homburg ${Date.now()}`;

  await signIn(page, "manager");
  const stockAddress = await addProduct(page, item, {
    [warehouseName]: 3,
    [shopName]: 1,
  });
  await createCollection(page, item, 2);
  await page.getByRole("link", { name: "Edit order" }).click();
  await page.getByLabel("Delivery", { exact: false }).first().check();
  await page.getByLabel("Send from").selectOption(warehouseName);
  await page.getByRole("button", { name: "Save changes" }).click();
  await press(page, "Confirm order", "Confirmed");

  const warehouse = await openAs(browser, "warehouse", page.url());
  await press(warehouse, "Start picking", "Picking");
  const report = async () => {
    await warehouse
      .getByRole("button", { name: "Can't find an item?" })
      .click();
    await warehouse
      .getByLabel(`How many are missing of ${item}, Navy, One size`)
      .fill("1");
    await press(warehouse, "Tell the manager", "Items missing");
  };
  await report();
  await expect(
    warehouse.getByRole("button", { name: /Mark as packed|Get the missing/ }),
  ).toHaveCount(0);

  // It turns up, then goes missing again.
  await press(warehouse, "We've found them", "Picking");
  await report();

  // The warehouse couldn't find it, so it isn't offered.
  await page.reload();
  const choice = page.getByLabel(`Where to get ${item}, Navy, One size`);
  await expect(choice.getByRole("option")).toHaveText([
    "Choose a location",
    `${shopName} (1 available)`,
  ]);
  await choice.selectOption({ index: 1 });
  await press(page, "Get the missing items", "Waiting for stock");
  await expect(
    page.getByRole("list", { name: "Order history" }).getByRole("listitem"),
  ).toHaveText([
    /^Created/,
    /^Confirmed/,
    /^PickingTom Baker/,
    /^Items reported missingTom Baker/,
    /^Missing items foundTom Baker/,
    /^Items reported missingTom Baker/,
    /^Missing items replacedGrace Lewis/,
  ]);

  const orderAddress = page.url();
  await page.goto(stockAddress);
  await expectStock(page, warehouseName, [2, 1, 1, 0]);
  await expect(page.getByRole("row", { name: /Couldn't be found/ })).toHaveText(
    /−12Couldn't be foundOrder \d+Grace Lewis$/,
  );

  // Once the replacement arrives, packing carries on where it stopped.
  await page.goto(orderAddress);
  await transfers(page).getByRole("link").click();
  await press(page, "Mark as sent", "Sent");
  await page.goto(orderAddress);
  await receive(
    page,
    await transfers(page).getByRole("link").innerText(),
    item,
    1,
  );
  await expect(status(page)).toHaveText("Picking");
  await press(page, "Mark as packed", "Packed");
  await press(page, "Mark as dispatched", "Dispatched");
  await page.goto(stockAddress);
  await expectStock(page, warehouseName, [1, 0, 1, 0]);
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

// The screens hide what people can't do. This checks that the database refuses it too, and that its
// numbers stay right when several people act at the same moment.
test("the database keeps to the rules when people skip the screens or act at once", async ({
  page,
}) => {
  onlyOnTemporaryDatabase();
  await signIn(page, "manager");
  const stockAddress = await addProduct(page, `Test Cloche ${Date.now()}`, {
    [warehouseName]: 3,
  });
  const variantId = stockAddress.split("/").at(-1)!;

  const [manager, warehouse, sales] = await Promise.all([
    connect("manager"),
    connect("warehouse"),
    connect("sales"),
  ]);
  const { data: locations } = await manager.from("locations").select();
  const idOf = (name: string) =>
    locations!.find((location) => location.name === name)!.id as string;
  const { data: customers } = await manager.from("customers").select().limit(1);

  async function createDraft(quantity: number) {
    const id = crypto.randomUUID();
    const { error } = await sales.rpc("save_draft_order", {
      id,
      version: 0,
      customer_id: customers![0].id,
      method: "collection",
      sending_location_id: idOf(shopName),
      items: [{ variant_id: variantId, quantity }],
    });
    expect(error).toBeNull();

    return id;
  }
  async function change(client: typeof manager, id: string, to: string) {
    const { data } = await client
      .from("orders")
      .update({ status: to })
      .eq("id", id)
      .select("id");

    return data?.length ? "changed" : "refused";
  }

  // Two orders for 2 of the warehouse's 3, at the same moment.
  const drafts = [await createDraft(2), await createDraft(2)];
  const confirmed = await Promise.all(
    drafts.map((id) =>
      sales.rpc("confirm_order", { id, version: 1, items_pence: 2000 }),
    ),
  );
  expect(confirmed.map(({ data }) => data === true).sort()).toEqual([
    false,
    true,
  ]);
  const id = drafts[confirmed.findIndex(({ data }) => data === true)];

  expect(await change(manager, id, "picking")).toBe("refused");

  // Sales staff see this order's transfer, but can't change it, and see no others.
  const { data: seen } = await sales
    .from("transfers")
    .select("id, order_id")
    .order("number", { ascending: false });
  expect(seen![0].order_id).toBe(id);
  expect(seen!.every(({ order_id }) => order_id !== null)).toBe(true);
  const transferId = seen![0].id as string;
  const { data: sentBySales } = await sales
    .from("transfers")
    .update({ status: "sent" })
    .eq("id", transferId)
    .select("id");
  expect(sentBySales ?? []).toEqual([]);

  // Nobody can link a transfer to an order, or change what's set aside for one.
  const linked = await manager.from("transfers").insert({
    id: crypto.randomUUID(),
    from_location_id: idOf(warehouseName),
    to_location_id: idOf(shopName),
    reason: "customer-collection",
    order_id: id,
  });
  expect(linked.error).not.toBeNull();
  const forced = await manager
    .from("order_items")
    .update({ reserved_quantity: 2 })
    .eq("order_id", id);
  expect(forced.error).not.toBeNull();

  await warehouse
    .from("transfers")
    .update({ status: "sent" })
    .eq("id", transferId);
  // Received and cancelled at the same moment. Either can go first.
  const [received, cancelled] = await Promise.all([
    manager.rpc("receive_transfer", {
      id: transferId,
      items: [{ variant_id: variantId, quantity: 2 }],
    }),
    change(manager, id, "cancelled"),
  ]);
  expect(received.data).toBe(true);
  expect(cancelled).toBe("changed");

  // Missing items: only the order's own staff report them, and only a manager replaces them.
  const second = await createDraft(3);
  await sales.rpc("confirm_order", {
    id: second,
    version: 1,
    items_pence: 3000,
  });
  const report = (client: typeof manager, version: number, quantity: number) =>
    client.rpc("report_missing_items", {
      id: second,
      version,
      items: [{ variant_id: variantId, quantity }],
    });
  // Tom Baker works at the warehouse, and this order is collected from the shop.
  expect((await report(warehouse, 2, 1)).error).not.toBeNull();
  expect((await report(sales, 2, 1)).error).not.toBeNull();
  // Only 2 are at the shop so far.
  expect((await report(manager, 2, 3)).error).not.toBeNull();
  expect((await report(manager, 1, 1)).data).toBe(false);
  expect((await report(manager, 2, 1)).data).toBe(true);

  const replace = (client: typeof manager, quantity: number) =>
    client.rpc("replace_missing_items", {
      id: second,
      version: 3,
      supplies: [
        {
          variant_id: variantId,
          from_location_id: idOf(shopName),
          quantity,
        },
      ],
    });
  expect((await replace(warehouse, 1)).error).not.toBeNull();
  // None are left anywhere, and 2 is more than the order needs.
  expect((await replace(manager, 1)).error).not.toBeNull();
  expect((await replace(manager, 2)).error).not.toBeNull();

  const { data: levels } = await manager
    .from("stock_levels")
    .select("location_id, on_hand, reserved, requested, in_transit")
    .eq("variant_id", variantId);
  const levelAt = (name: string) =>
    levels!.find(({ location_id }) => location_id === idOf(name));
  expect(levelAt(warehouseName)).toMatchObject({ on_hand: 1, reserved: 1 });
  expect(levelAt(shopName)).toMatchObject({
    on_hand: 2,
    reserved: 2,
    requested: 1,
    in_transit: 0,
  });

  // Cancelling takes the missing one off the stock, and frees the rest.
  expect(await change(manager, second, "cancelled")).toBe("changed");
  const { data: after } = await manager
    .from("stock_levels")
    .select("on_hand, reserved, requested, in_transit")
    .eq("variant_id", variantId)
    .order("on_hand");
  const nothingWaiting = { reserved: 0, requested: 0, in_transit: 0 };
  expect(after).toEqual([
    { on_hand: 0, ...nothingWaiting },
    { on_hand: 1, ...nothingWaiting },
    { on_hand: 1, ...nothingWaiting },
  ]);
});
