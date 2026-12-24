import type { ReactNode } from "react";

import { requireUser } from "@/app/access";
import { signOut } from "@/app/(signed-in)/actions";
import { SignedInUser } from "@/modules/users/ui/components/signed-in-user";
import { AppHeader } from "@/shared/layout/app-header";
import { AppSidebar } from "@/shared/layout/app-sidebar";
import { mainNavigation } from "@/shared/layout/navigation";
import { SidebarInset, SidebarProvider } from "@/shared/ui/sidebar";

export default async function SignedInLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await requireUser();
  const areas = mainNavigation
    .map(({ area }) => area)
    .filter((area) => user.canOpen(area));

  return (
    <SidebarProvider>
      <AppSidebar areas={areas} />
      <SidebarInset className="min-w-0">
        <AppHeader>
          <SignedInUser
            name={user.name}
            roles={user.roles}
            signOutAction={signOut}
          />
        </AppHeader>
        <div className="flex-1 space-y-6 p-4 md:p-6">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  );
}
