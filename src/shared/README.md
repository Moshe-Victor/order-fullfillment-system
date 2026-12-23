# Shared

Code that more than one feature uses. It never imports a feature, a page or the database.

- `ui/`: shadcn/ui parts, such as buttons and menus. Add more with `pnpm dlx shadcn@4.24.1 add <name>`.
- `layout/`: the sidebar, header, theme switch and page headings
- `hooks/` and `lib/`: small helpers used by the shadcn/ui parts
- `domain/`: not created yet. It's for business rules shared by several modules, and may only import itself.
