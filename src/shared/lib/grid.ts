import {
  AllCommunityModule,
  ModuleRegistry,
  themeQuartz,
} from "ag-grid-community";

// Every AG Grid table imports this file, which also switches on the free Community features.
ModuleRegistry.registerModules([AllCommunityModule]);

// Uses the shadcn/ui colours, so the table follows light and dark mode.
export const gridTheme = themeQuartz.withParams({
  accentColor: "var(--primary)",
  backgroundColor: "var(--card)",
  borderColor: "var(--border)",
  browserColorScheme: "inherit",
  fontFamily: "inherit",
  foregroundColor: "var(--card-foreground)",
  headerBackgroundColor: "var(--muted)",
  headerTextColor: "var(--foreground)",
  rowHoverColor: "var(--accent)",
  wrapperBorderRadius: "var(--radius)",
});
