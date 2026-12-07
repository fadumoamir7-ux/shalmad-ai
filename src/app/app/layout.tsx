import { Suspense } from "react";

import { AppShell } from "@/components/app/app-shell";

export const instant = false;

function AppShellFallback() {
  return (
    <div className="flex min-h-full flex-1 items-center justify-center">
      <p className="text-[14px] text-muted">Checking session…</p>
    </div>
  );
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<AppShellFallback />}>
      <AppShell>{children}</AppShell>
    </Suspense>
  );
}
