# Order fulfilment system

A web app for a made-up clothing business. It will manage products, customers, stock, sales orders and transfers between locations.

So far, people can sign in and see the pages their role allows. The Products page lists 200 made-up products with search, and the manager can change their prices and add new products. The Stock page shows how many of each size and colour the warehouse and two shops have. The manager can adjust those numbers, and every change is kept in a history. Sales staff and the manager can add customers, and create and edit draft orders that show the total and its VAT. Confirming an order fixes its prices and sets its stock aside, and warehouse and shop staff can then see it. If some items are at another location, the app requests a transfer by itself, and the order shows "Waiting for stock" until they arrive. If staff can't find an item, or fewer arrive than were sent, the manager chooses where to get others from. They pick, pack and send the orders at their own location, or hand them to a customer who collects from a shop. The manager can do that everywhere, and can cancel an order until it leaves. Every order shows who did each step and when. Warehouse and shop staff and the manager can move stock between locations: they request a transfer, send it and count what arrives, and each transfer keeps its history. The manager is told if any items go missing. A low-stock list shows what each location is running out of. The manager's Dashboard shows how many orders are at each status, which ones are held up, the transfers in transit, how much is low in each location, and the value of the orders confirmed today and in the last 7 days. The admin adds users on the Users page and sets their roles, and a new user can sign in straight away. All sample data is made up.

## Run it on a Mac

You type these commands in the Terminal app.

1. **Install Node.js**, which runs the app. Download the LTS version from [nodejs.org](https://nodejs.org). If you already have it, `node --version` should show 26, or 24.15 or newer.
2. **Install pnpm**, which downloads the libraries the app uses:

   ```bash
   npm install --global pnpm
   ```

3. **Copy the project to your Mac** and go into its folder:

   ```bash
   mkdir -p ~/Documents/projects
   cd ~/Documents/projects
   git clone https://github.com/moshe-victor/order-fullfillment-system.git order-fulfilment-system
   cd order-fulfilment-system
   ```

4. **Download the libraries:**

   ```bash
   pnpm install
   ```

5. **Start the app:**

   ```bash
   pnpm dev
   ```

6. Open [http://localhost:3000](http://localhost:3000) in your browser. To stop the app, press Control + C in Terminal.

You'll see a message saying the database isn't connected yet, and you can't sign in until it is. To fix that, follow "Connect Supabase" below.

## Commands

| Command                   | What it does                                                      |
| ------------------------- | ----------------------------------------------------------------- |
| `pnpm dev`                | Starts the app and updates it as files change                     |
| `pnpm build`              | Builds the finished version of the app                            |
| `pnpm start`              | Runs the finished version, after `pnpm build`                     |
| `pnpm lint`               | Looks for common mistakes and untidy formatting                   |
| `pnpm format`             | Tidies the formatting for you                                     |
| `pnpm typecheck`          | Checks that data is used consistently (TypeScript)                |
| `pnpm test`               | Runs the quick tests                                              |
| `pnpm test:e2e`           | Opens the app in a real browser, signs in and checks the pages    |
| `pnpm check:architecture` | Checks that files only import what the folder rules allow         |
| `pnpm db:types`           | Updates the TypeScript description of the database (needs Docker) |

Before the first `pnpm test:e2e`, download the test browser with `pnpm exec playwright install chromium`. The tests that adjust stock, or add a product, customer, order or user, change an order's status or move stock, are skipped on your online database, because the app can't delete what they leave behind.

GitHub runs lint, typecheck, check:architecture, test, build and test:e2e on every pull request.

## Connect Supabase

Supabase is the online database where the app keeps its information. The Free plan is enough.

1. **Create a project** at [supabase.com/dashboard](https://supabase.com/dashboard) and wait until it's ready. Keep its database password somewhere safe.
2. **Copy the example settings file.** In Terminal, in the project folder:

   ```bash
   cp .env.example .env.local
   open -e .env.local
   ```

3. **Fill in the two values.** On your project's page in Supabase, select **Connect** to find the project URL and the **publishable** key. Paste each one after its `=` sign, then save.
4. **Sign in to Supabase from Terminal.** This opens your browser:

   ```bash
   pnpm supabase login
   ```

5. **Choose your project** from the list this shows:

   ```bash
   pnpm supabase link
   ```

6. **Create the tables.** This runs the files in `supabase/migrations` on your online database. It lists them and asks before it starts:

   ```bash
   pnpm supabase db push --remote
   ```

7. **Turn off public sign-ups**, so that only people you add have an account. In the dashboard, open **Authentication**, then **Sign In / Providers**, and switch off **Allow new users to sign up**.
8. **Add the sample users**, as described below.
9. Stop the app if it's running, start it again with `pnpm dev`, and sign in.

When a later version adds database changes, run step 6 again.

**Never share or commit `.env.local`, and never use a secret key in it.** Git is set up to ignore the file.

### Sample users

There is one made-up user for each role. They share one password, which you choose. Tom Baker works at the Main Warehouse, so he can only pick, pack and send its orders:

| Email                   | Name        | Role                     |
| ----------------------- | ----------- | ------------------------ |
| `sales@example.com`     | Priya Shah  | Sales staff              |
| `warehouse@example.com` | Tom Baker   | Warehouse and shop staff |
| `manager@example.com`   | Grace Lewis | Manager                  |
| `admin@example.com`     | Daniel Reed | Admin                    |

To add them, open the **SQL Editor** in the Supabase dashboard. Paste this line with your own password of at least 12 characters, then everything in `supabase/sample-users.sql` below it, and select **Run**:

```sql
set sample.password = 'your password here';
```

To add more people, sign in as the admin and open the Users page.

Do the same again to change the password. Don't save it in the project's files, except in `.env.local` as `SAMPLE_USER_PASSWORD` if you want to run `pnpm test:e2e`.

### If the app can't reach the database

- **You haven't used it for a week or so.** Supabase pauses free projects that aren't used. Open the project in the Supabase dashboard and restore it. Your data is kept.
- **You've just connected it.** Check that step 6 finished, and that both values in `.env.local` are from the same project.

### For developers: a local copy

The checks on GitHub use a temporary database instead of the online one. To run the same thing yourself you need [Docker](https://www.docker.com), then `pnpm supabase start`. `.github/workflows/checks.yml` shows how to add the sample users to it. `pnpm db:types` reads this local copy.

## Where things are

| Folder                              | What it holds                                   |
| ----------------------------------- | ----------------------------------------------- |
| `src/app`                           | The pages, including `/sandbox`                 |
| `src/modules`                       | One folder per feature, each with a README      |
| `src/shared`                        | Code that several features use                  |
| `src/infrastructure`                | Supabase, settings and logging                  |
| `src/composition`                   | Connects actions to the database                |
| `supabase`                          | Database settings and changes                   |
| `tests`, `e2e`                      | Quick tests and the browser test                |
| `.claude/skills/clean-architecture` | The architecture guide this project is based on |

`CLAUDE.md` explains the folder rules in detail.
