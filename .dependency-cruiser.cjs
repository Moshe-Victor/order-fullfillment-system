// The architecture rules. `pnpm check:architecture` fails if any import breaks one.
// Dependencies point inwards: ui and adapters -> application -> domain.

const MODULE = "(^|/)src/modules/([^/]+)";

/** @type {import("dependency-cruiser").IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: "domain-stays-pure",
      comment:
        "Business rules may only import their own module's domain and src/shared/domain. No libraries.",
      severity: "error",
      from: { path: `${MODULE}/domain/` },
      to: {
        pathNot: ["(^|/)src/modules/$2/domain/", "(^|/)src/shared/domain/"],
      },
    },
    {
      name: "application-stays-pure",
      comment:
        "Use cases may only import their own module's application and domain, and src/shared/domain. No libraries.",
      severity: "error",
      from: { path: `${MODULE}/application/` },
      to: {
        pathNot: [
          "(^|/)src/modules/$2/(application|domain)/",
          "(^|/)src/shared/domain/",
        ],
      },
    },
    {
      name: "shared-domain-stays-pure",
      comment: "src/shared/domain may only import itself.",
      severity: "error",
      from: { path: "(^|/)src/shared/domain/" },
      to: { pathNot: "(^|/)src/shared/domain/" },
    },
    {
      name: "no-imports-between-modules",
      comment:
        "One module never imports another. Describe what you need as a port, and connect it in src/composition.",
      severity: "error",
      from: { path: `${MODULE}/` },
      to: { path: `${MODULE}/`, pathNot: "(^|/)src/modules/$2/" },
    },
    {
      name: "adapters-do-not-reach-outwards",
      comment: "Adapters never import screens, pages or the composition.",
      severity: "error",
      from: { path: `${MODULE}/adapters/` },
      to: {
        path: "(^|/)src/(app|composition|modules/[^/]+/ui|shared/(ui|layout|hooks))/",
      },
    },
    {
      name: "ui-does-not-touch-the-database",
      comment:
        "Screens never import adapters, the composition or Supabase. The browser client is the one exception.",
      severity: "error",
      from: { path: `${MODULE}/ui/` },
      to: {
        path: "(^|/)src/(app|composition|infrastructure|modules/[^/]+/adapters)/|node_modules/@supabase/",
        pathNot: "(^|/)src/infrastructure/supabase/browser-client",
      },
    },
    {
      name: "pages-go-through-composition",
      comment:
        "Pages get use cases from src/composition, not from adapters or infrastructure.",
      severity: "error",
      from: { path: "(^|/)src/app/" },
      to: {
        path: "(^|/)src/(infrastructure|modules/[^/]+/adapters)/|node_modules/@supabase/",
        pathNot: "(^|/)src/infrastructure/supabase/browser-client",
      },
    },
    {
      name: "composition-does-not-import-pages",
      comment: "Pages import the composition, never the other way round.",
      severity: "error",
      from: { path: "(^|/)src/composition/" },
      to: { path: "(^|/)src/app/" },
    },
    {
      name: "infrastructure-stands-alone",
      comment:
        "Infrastructure never imports features, pages or the composition.",
      severity: "error",
      from: { path: "(^|/)src/infrastructure/" },
      to: { path: "(^|/)src/(app|composition|modules)/" },
    },
    {
      name: "shared-stands-alone",
      comment: "Shared code never imports the code that uses it.",
      severity: "error",
      from: { path: "(^|/)src/shared/" },
      to: { path: "(^|/)src/(app|composition|infrastructure|modules)/" },
    },
    {
      name: "no-ag-grid-enterprise",
      comment: "Only the free Community edition of AG Grid is allowed.",
      severity: "error",
      from: {},
      to: { path: "ag-grid-enterprise|@ag-grid-enterprise" },
    },
    {
      name: "no-circular-imports",
      comment: "Two files that import each other are hard to change safely.",
      severity: "error",
      from: {},
      to: { circular: true },
    },
    {
      name: "no-broken-imports",
      comment: "Every import must point to something that exists.",
      severity: "error",
      from: {},
      to: { couldNotResolve: true },
    },
  ],
  options: {
    doNotFollow: { path: "node_modules" },
    enhancedResolveOptions: {
      conditionNames: ["import", "require", "node", "default", "types"],
      exportsFields: ["exports"],
    },
    tsConfig: { fileName: "tsconfig.json" },
    // Also checks `import type`, which disappears when the app is built.
    tsPreCompilationDeps: true,
  },
};
