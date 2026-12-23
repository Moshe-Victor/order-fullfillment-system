# Order fulfilment system

A web app for a made-up clothing business. It will manage products, customers, stock, sales orders and transfers between locations.

This is only the starting structure. The pages are empty and all sample data is made up.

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

You'll see a message saying the database isn't connected yet. That's expected.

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

Supabase is the database. The app runs without it for now, so you can skip this until a later stage.

1. In your Supabase project, find the project URL and the **publishable** key.
2. Copy the example settings file:

   ```bash
   cp .env.example .env.local
   ```

3. Put the two values in `.env.local`.
4. Stop the app and start it again with `pnpm dev`. The message goes away when both settings are filled in. It doesn't test the connection itself.

**Never share or commit `.env.local`, and never use a secret key in it.** Git is set up to ignore the file.

Database changes will live in `supabase/migrations`. To try them on your own computer you need [Docker](https://www.docker.com), then `pnpm supabase start`.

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
