import Link from "next/link";
import { redirect } from "next/navigation";

import { AppSidebar } from "@/components/app/sidebar";
import { getCurrentUser } from "@/server/auth/session";

export async function AppShell({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/signin?next=/app");
  }

  return (
    <div className="flex min-h-full flex-1">
      <div className="hidden md:block">
        <AppSidebar role={user.role} email={user.email} />
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-3 border-b border-[var(--line)] px-4 py-3 md:px-6">
          <div className="md:hidden">
            <Link href="/app" className="text-[14px] font-medium">
              SHALMAD AI
            </Link>
          </div>
          <p className="min-w-0 truncate text-[13.5px] text-muted">
            Signed in as <span className="text-ink">{user.email}</span>
            <span className="ml-2 rounded-full border border-[var(--line)] px-2 py-0.5 text-[11px] uppercase tracking-[0.06em] text-faint">
              {user.role}
            </span>
          </p>
          <nav className="flex gap-2 overflow-x-auto md:hidden" aria-label="Mobile studio">
            <Link href="/app" className="rounded-full border border-[var(--line)] px-3 py-1 text-[12px]">
              Home
            </Link>
            <Link
              href="/app/director"
              className="rounded-full border border-[var(--line)] px-3 py-1 text-[12px]"
            >
              Director
            </Link>
            <Link
              href="/app/settings"
              className="rounded-full border border-[var(--line)] px-3 py-1 text-[12px]"
            >
              Settings
            </Link>
            {user.role === "admin" ? (
              <Link
                href="/admin"
                className="rounded-full border border-[var(--line)] px-3 py-1 text-[12px]"
              >
                Admin
              </Link>
            ) : null}
          </nav>
        </header>
        <div className="flex-1 overflow-auto p-4 md:p-6">{children}</div>
      </div>
    </div>
  );
}
