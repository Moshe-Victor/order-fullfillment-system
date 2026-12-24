import { PackageCheck } from "lucide-react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { getCurrentUser } from "@/app/access";
import { signIn } from "@/app/sign-in/actions";
import { getSetupProblems } from "@/composition/setup-status";
import { SignInForm } from "@/modules/users/ui/components/sign-in-form";
import { SetupNotice } from "@/shared/layout/setup-notice";
import { ThemeSwitch } from "@/shared/layout/theme-switch";

export const metadata: Metadata = { title: "Sign in" };

export default async function SignInPage() {
  if (await getCurrentUser()) redirect("/");

  const problems = getSetupProblems();

  return (
    <div className="flex min-h-svh flex-col bg-muted/40">
      <div className="flex justify-end p-4">
        <ThemeSwitch />
      </div>
      <main className="mx-auto w-full max-w-sm flex-1 space-y-6 px-4 py-12">
        <div className="space-y-2 text-center">
          <PackageCheck className="mx-auto size-8" aria-hidden="true" />
          <h1 className="text-2xl font-semibold tracking-tight">Sign in</h1>
          <p className="text-muted-foreground">Order fulfilment</p>
        </div>
        {problems.length > 0 ? (
          <SetupNotice problems={problems} />
        ) : (
          <div className="rounded-xl border bg-card p-6 text-card-foreground">
            <SignInForm action={signIn} />
          </div>
        )}
      </main>
    </div>
  );
}
