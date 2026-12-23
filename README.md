# Order fulfilment system

A web app for a made-up clothing business. It will manage products, customers, stock, sales orders and transfers between locations.

So far, the Stock page lists the three places that hold stock. The other pages are empty. All sample data is made up.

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

You'll see a message saying the database isn't connected yet. To fix that, follow "Connect Supabase" below.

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
| `pnpm test:e2e`           | Opens the app in a real browser and checks the home page          |
| `pnpm check:architecture` | Checks that files only import what the folder rules allow         |
| `pnpm db:types`           | Updates the TypeScript description of the database (needs Docker) |

Before the first `pnpm test:e2e`, download the test browser with `pnpm exec playwright install chromium`.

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

7. Stop the app if it's running, start it again with `pnpm dev`, and open the Stock page.

When a later version adds database changes, run step 6 again.

**Never share or commit `.env.local`, and never use a secret key in it.** Git is set up to ignore the file.

### If the Stock page can't load

- **You haven't used it for a week or so.** Supabase pauses free projects that aren't used. Open the project in the Supabase dashboard and restore it. Your data is kept.
- **You've just connected it.** Check that step 6 finished, and that both values in `.env.local` are from the same project.

### For developers: a local copy

The checks on GitHub use a temporary database instead of the online one. To run the same thing yourself you need [Docker](https://www.docker.com), then `pnpm supabase start`. `pnpm db:types` reads this local copy.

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
