# Migrations

Each database change is a small SQL file in this folder. They run in date order, and each one runs only once. Never edit a file after it has been used: add a new one instead.

Create one with `pnpm supabase migration new <name>`.
