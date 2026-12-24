import { type Browser, expect, type Page, test } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";

import { signIn } from "./sign-in";
import { onlyOnTemporaryDatabase } from "./temporary-database";

// Needs a connected database: see "Connect Supabase" in README.md.
const warehouseName = "Main Warehouse";
const shopName = "High Street Shop";
const password = `made up ${crypto.randomUUID()}`;

function status(page: Page) {
  return page.getByRole("main").locator("dl").first().locator("dd").first();
}

async function newWindow(browser: Browser) {
  return (await browser.newContext()).newPage();
}

async function signInWith(page: Page, email: string) {
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.getByRole("button", { name: "Sign out" }).waitFor();
}

function menu(page: Page) {
  return page.getByRole("navigation", { name: "Main" }).getByRole("link");
}

test("the admin adds shop staff, who receive a transfer and hand over an order", async ({
  page,
  browser,
}) => {
  test.slow();
  onlyOnTemporaryDatabase();
  const stamp = Date.now();
  const name = `Zoe Marsh ${stamp}`;
  const email = `zoe.${stamp}@example.com`;
  const item = `Test Bowler ${stamp}`;

  await signIn(page, "admin");
  await page.getByRole("link", { name: "Users", exact: true }).click();
  await page.getByRole("link", { name: "Add a user" }).click();
  await page.getByLabel("Name").fill(name);
  await page.getByLabel("Email").fill("SALES@example.com");
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Add user" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toHaveText(
    "Choose at least one role.",
  );
  await page.getByLabel("Warehouse and shop staff").check();
  await page.getByLabel("Works at").selectOption(shopName);
  await page.getByRole("button", { name: "Add user" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toHaveText(
    "There's already a user with that email address.",
  );
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Add user" }).click();
  await expect(page.getByRole("row", { name: new RegExp(name) })).toHaveText(
    `${name}${email}Warehouse and shop staff${shopName}`,
  );

  // The new person signs in, and only gets what their role allows.
  const zoe = await newWindow(browser);
  await signInWith(zoe, email);
  await expect(menu(zoe)).toHaveText([
    "Orders",
    "Products",
    "Stock",
    "Transfers",
    "Sandbox",
  ]);
  for (const address of ["/users", "/users/new", "/customers", "/"]) {
    await zoe.goto(address);
    await expect(
      zoe.getByRole("heading", {
        level: 1,
        name: address === "/" ? "Orders" : "You can't open that page",
      }),
    ).toBeVisible();
  }

  // The manager adds a product that only the warehouse has.
  const manager = await newWindow(browser);
  await signIn(manager, "manager");
  await manager.goto("/products/new");
  await manager.getByLabel("Name").fill(item);
  await manager.getByLabel("Category").selectOption("Hats");
  await manager.getByLabel("Price in pounds, including VAT").fill("10.00");
  await manager.getByLabel("Navy").check();
  await manager.getByRole("button", { name: "Add product" }).click();
  await manager.getByRole("link", { name: /-NVY-ONE$/ }).click();
  await manager.getByLabel("Add", { exact: true }).check();
  await manager.getByLabel("How many").fill("5");
  await manager.getByLabel("Reason").selectOption("New stock arrived");
  await manager.getByRole("button", { name: "Save adjustment" }).click();
  await expect(
    manager
      .getByRole("table", { name: "Stock in each location" })
      .getByRole("row", { name: new RegExp(`^${warehouseName}`) }),
  ).toContainText("5");

  // Sales staff take an order for collection from the shop, so a transfer is requested.
  const sales = await newWindow(browser);
  await signIn(sales, "sales");
  await sales.goto("/orders/new");
  await sales.getByLabel("Find a customer").fill("amelia wright");
  await sales.getByRole("button", { name: /^Amelia Wright/ }).click();
  await sales.getByLabel("Collect from shop").check();
  await sales
    .getByLabel("Collect from", { exact: true })
    .selectOption(shopName);
  await sales.getByLabel("Find an item to add").fill(item);
  await sales.getByRole("button", { name: new RegExp(item) }).click();
  await sales.getByRole("button", { name: "Save draft order" }).click();
  await sales.getByRole("button", { name: "Confirm order" }).click();
  await expect(status(sales)).toHaveText("Waiting for stock");
  const orderAddress = sales.url();

  const warehouse = await newWindow(browser);
  await signIn(warehouse, "warehouse");
  await warehouse.goto(orderAddress);
  const transferLink = warehouse
    .getByRole("list", { name: "Transfers for this order" })
    .getByRole("link");
  await transferLink.click();
  await warehouse.getByRole("button", { name: "Mark as sent" }).click();
  await expect(status(warehouse)).toHaveText("Sent");

  // The new person finishes it without the manager's help.
  await zoe.goto(warehouse.url());
  await zoe.getByLabel(`How many arrived of ${item}, Navy, One size`).fill("1");
  await zoe.getByRole("button", { name: "Mark as received" }).click();
  await expect(status(zoe)).toHaveText("Received");
  await zoe.goto(orderAddress);
  for (const [button, newStatus] of [
    ["Start picking", "Picking"],
    ["Mark as ready to collect", "Ready to collect"],
    ["Mark as collected", "Collected"],
  ]) {
    await zoe.getByRole("button", { name: button }).click();
    await expect(status(zoe)).toHaveText(newStatus);
  }
  await expect(
    zoe.getByRole("list", { name: "Order history" }).getByRole("listitem"),
  ).toContainText(["Priya Shah", "Priya Shah", name, name, name]);

  // A new role counts from the next page they open.
  await page.getByRole("link", { name }).click();
  await page.getByLabel("Warehouse and shop staff").uncheck();
  await page.getByLabel("Sales staff").check();
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("row", { name: new RegExp(name) })).toHaveText(
    `${name}${email}Sales staffNo set location`,
  );
  await zoe.goto("/customers");
  await expect(
    zoe.getByRole("heading", { level: 1, name: "Customers" }),
  ).toBeVisible();
  await zoe.goto("/transfers");
  await expect(
    zoe.getByRole("heading", { name: "You can't open that page" }),
  ).toBeVisible();
});

test("the admin can't remove their own admin role", async ({ page }) => {
  await signIn(page, "admin");
  await page.goto("/users");
  await page.getByRole("link", { name: "Daniel Reed" }).click();

  await expect(page.getByLabel("Admin", { exact: true })).toBeChecked();
  await expect(page.getByLabel("Admin", { exact: true })).toBeDisabled();
});

for (const user of ["sales", "warehouse", "manager"] as const) {
  test(`the ${user} user can't open the Users pages`, async ({ page }) => {
    await signIn(page, user);
    for (const address of ["/users", "/users/new"]) {
      await page.goto(address);
      await expect(
        page.getByRole("heading", { name: "You can't open that page" }),
      ).toBeVisible();
    }
  });
}

// The screens hide what people can't do. This checks that the database refuses it too.
test("the database only lets an admin add or change users", async () => {
  onlyOnTemporaryDatabase();
  const visitor = () =>
    createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
      { auth: { persistSession: false } },
    );
  async function connect(email: string, secret: string) {
    const client = visitor();
    const { data, error } = await client.auth.signInWithPassword({
      email,
      password: secret,
    });
    expect(error).toBeNull();

    return { client, id: data.user!.id };
  }
  const samplePassword = process.env.SAMPLE_USER_PASSWORD!;
  const newUser = (roles: string[], change = {}) => {
    const id = crypto.randomUUID();
    return {
      id,
      email: `${id}@example.com`,
      password,
      name: "Test",
      roles,
      ...change,
    };
  };

  for (const user of ["sales", "warehouse", "manager"]) {
    const { client, id } = await connect(`${user}@example.com`, samplePassword);
    expect((await client.rpc("list_users")).error).not.toBeNull();
    expect(
      (await client.rpc("add_user", newUser(["admin"]))).error,
    ).not.toBeNull();
    expect(
      (await client.rpc("change_user", { id, name: "Me", roles: ["admin"] }))
        .error,
    ).not.toBeNull();
    // Nor by going to the table itself.
    expect(
      (
        await client
          .from("profiles")
          .update({ roles: ["admin"] })
          .eq("id", id)
      ).error,
    ).not.toBeNull();
    const { data: seen } = await client.from("profiles").select("id");
    expect(seen).toEqual([{ id }]);
  }
  expect((await visitor().rpc("list_users")).error).not.toBeNull();
  expect(
    (await visitor().rpc("add_user", newUser(["admin"]))).error,
  ).not.toBeNull();

  const { client: admin } = await connect("admin@example.com", samplePassword);
  for (const bad of [
    newUser([]),
    newUser(["owner"]),
    newUser(["fulfilment"]),
    newUser(["sales"], { password: "short" }),
    newUser(["sales"], { email: "not an email" }),
    newUser(["sales"], { email: "SALES@example.com" }),
  ]) {
    expect((await admin.rpc("add_user", bad)).error).not.toBeNull();
    // Nothing is left behind.
    expect((await visitor().auth.signInWithPassword(bad)).error).not.toBeNull();
  }

  // Two admins remove each other at the same moment. Only one can succeed.
  const pair = [newUser(["admin"]), newUser(["admin"])];
  for (const added of pair) {
    expect((await admin.rpc("add_user", added)).error).toBeNull();
  }
  const [first, second] = await Promise.all(
    pair.map(({ email }) => connect(email, password)),
  );
  const demote = (client: typeof admin, id: string) =>
    client.rpc("change_user", { id, name: "Test", roles: ["sales"] });
  expect((await demote(first.client, first.id)).error).not.toBeNull();
  const results = await Promise.all([
    demote(first.client, second.id),
    demote(second.client, first.id),
  ]);
  expect(results.filter(({ data }) => data === true)).toHaveLength(1);
});
