# Shared

Code that more than one feature uses. It never imports a feature, a page or the database.

- `ui/`: shadcn/ui parts, such as buttons and menus. Add more with `pnpm dlx shadcn@4.24.1 add <name>`.
- `layout/`: the sidebar, header, theme switch, page headings and dashboard boxes
- `forms/`: form parts that several features use, such as an address or a search box to pick from
- `hooks/` and `lib/`: small helpers, such as the colours for AG Grid tables
- `domain/`: business rules shared by several modules. It may only import itself.
