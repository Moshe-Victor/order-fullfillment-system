# Composition

The only place that connects use cases to the adapters that do the database work. It runs on the server only, so every file starts with `import "server-only"`.

Pages, route handlers and server actions in `src/app` import from here.
