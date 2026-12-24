import { expect, test } from "@playwright/test";

import { type SampleUser, signIn } from "./sign-in";

// Each made-up user, the menu they should see and the page they start on.
const users: { user: SampleUser; menu: string[]; startsOn: string }[] = [
  {
    user: "sales",
    menu: ["Orders", "Products", "Customers", "Stock"],
    startsOn: "Orders",
  },
  {
    user: "warehouse",
    menu: ["Orders", "Products", "Stock", "Transfers"],
    startsOn: "Orders",
  },
  {
    user: "manager",
    menu: [
      "Dashboard",
      "Orders",
      "Products",
      "Customers",
      "Stock",
      "Transfers",
    ],
    startsOn: "Dashboard",
  },
  {
    user: "admin",
    menu: ["Products", "Stock", "Users"],
    startsOn: "Products",
  },
];

for (const { user, menu, startsOn } of users) {
  test(`the ${user} user sees their own menu`, async ({ page }) => {
    await signIn(page, user);

    await expect(
      page.getByRole("heading", { level: 1, name: startsOn }),
    ).toBeVisible();
    await expect(
      page.getByRole("navigation", { name: "Main" }).getByRole("link"),
    ).toHaveText([...menu, "Sandbox"]);
  });
}

test("a wrong password is refused", async ({ page }) => {
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill("manager@example.com");
  await page.getByLabel("Password").fill("not the password");
  await page.getByRole("button", { name: "Sign in" }).click();

  await expect(
    page.getByText("The email or password isn't right."),
  ).toBeVisible();
});

test("typing the address of a page outside your role doesn't open it", async ({
  page,
}) => {
  await signIn(page, "warehouse");
  await page.goto("/customers");

  await expect(
    page.getByRole("heading", { name: "You can't open that page" }),
  ).toBeVisible();
});

test("pages need you to be signed in", async ({ page }) => {
  await signIn(page, "manager");
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();

  await page.goto("/stock");
  await expect(page).toHaveURL("/sign-in");
});
