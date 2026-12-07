import { Suspense } from "react";

import { StudioShell } from "@/components/studio/studio-shell";

export const instant = false;

export default function StudioLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-full flex-1 items-center justify-center">
          <p className="text-[14px] text-muted">Loading studio…</p>
        </div>
      }
    >
      <StudioShell>{children}</StudioShell>
    </Suspense>
  );
}
