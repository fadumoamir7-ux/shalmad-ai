import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { LogoutButton } from "@/components/auth/logout-button";
import { getCurrentUser } from "@/server/auth/session";

export const instant = false;

export const metadata = {
  title: "Dashboard",
};

async function DashboardContent() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/signin?next=/dashboard");
  }
  if (user.role === "admin") {
    redirect("/admin");
  }

  return (
    <main className="mx-auto max-w-3xl px-5 py-10">
      <p className="text-[12px] uppercase tracking-[0.08em] text-muted">User</p>
      <h1 className="mt-1 text-[28px] font-medium tracking-[-0.03em]">Dashboard</h1>
      <p className="mt-2 text-[14px] text-muted">
        Welcome, <span className="text-ink">{user.username}</span>. Your role is{" "}
        <strong className="text-ink">USER</strong> (server-verified).
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <Link
          href="/studio/video"
          className="rounded-[16px] border border-[var(--line)] bg-[var(--s2)] p-5 transition hover:border-[var(--line-3)]"
        >
          <h2 className="text-[16px] font-medium">Create video</h2>
          <p className="mt-2 text-[13.5px] text-muted">
            UGC, text-to-video, and image-to-video with Director.
          </p>
        </Link>
        <Link
          href="/studio"
          className="rounded-[16px] border border-[var(--line)] bg-[var(--s2)] p-5 transition hover:border-[var(--line-3)]"
        >
          <h2 className="text-[16px] font-medium">Studio home</h2>
          <p className="mt-2 text-[13.5px] text-muted">
            Drop a product photo and brief into the composer.
          </p>
        </Link>
      </div>

      <div className="mt-10">
        <LogoutButton />
      </div>
    </main>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-lg px-5 py-20">
          <p className="text-muted">Loading dashboard…</p>
        </main>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
