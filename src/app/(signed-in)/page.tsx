import { redirect } from "next/navigation";

import { requireUser } from "@/app/access";
import { EmptyPage } from "@/shared/layout/empty-page";
import { mainNavigation } from "@/shared/layout/navigation";

export default async function DashboardPage() {
  const user = await requireUser();

  // The dashboard is also the home page. Anyone who can't see it starts on the first page they can.
  if (!user.canOpen("dashboard")) {
    const firstPage = mainNavigation.find(({ area }) => user.canOpen(area));

    redirect(firstPage?.href ?? "/no-access");
  }

  return (
    <EmptyPage
      title="Dashboard"
      description="An overview of orders and stock."
    />
  );
}
