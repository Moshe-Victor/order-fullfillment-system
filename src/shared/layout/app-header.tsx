import type { ReactNode } from "react";

import { ThemeSwitch } from "@/shared/layout/theme-switch";
import { SidebarTrigger } from "@/shared/ui/sidebar";

export function AppHeader({ children }: { children: ReactNode }) {
  return (
    <header className="flex h-14 shrink-0 items-center gap-3 border-b px-4">
      <SidebarTrigger />
      <div className="ml-auto flex min-w-0 items-center gap-3">
        {children}
        <ThemeSwitch />
      </div>
    </header>
  );
}
