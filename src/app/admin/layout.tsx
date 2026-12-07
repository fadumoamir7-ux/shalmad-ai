import { redirect } from "next/navigation";
import { Suspense } from "react";

import { AdminShell } from "@/components/superadmin/admin-shell";
import { getCurrentUser } from "@/server/auth/session";

export const instant = false;

async function AdminGate({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/signin?next=/admin");
  }
  if (user.role !== "admin") {
    return (
      <main className="mx-auto max-w-lg px-5 py-20">
        <h1 className="text-[28px] font-medium">403 Forbidden</h1>
        <p className="mt-3 text-[var(--muted)]">
          ADMIN access required. This check is enforced on the server.
        </p>
      </main>
    );
  }

  return (
    <AdminShell
      admin={{
        email: user.email,
        username: user.username,
        name: user.name,
      }}
    >
      {children}
    </AdminShell>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-[100] h-[2px]">
          <div className="nav-progress-run h-full bg-slate-900 shadow-[0_0_8px_rgba(15,23,42,0.35)]" />
        </div>
      }
    >
      <AdminGate>{children}</AdminGate>
    </Suspense>
  );
}
