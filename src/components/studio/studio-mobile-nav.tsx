"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Menu, X } from "lucide-react";
import { useState } from "react";

import {
  STUDIO_ACCOUNT,
  STUDIO_CREATE,
  STUDIO_LIBRARY,
} from "@/lib/studio-nav";
import { cn } from "@/lib/utils";

export function StudioMobileNav({
  email,
  credits,
}: {
  email: string;
  credits: number;
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/signin?next=/studio");
    router.refresh();
  }

  return (
    <>
      <button
        type="button"
        className="m-menu-btn"
        aria-label={open ? "Close menu" : "Open menu"}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        {open ? <X className="size-5" /> : <Menu className="size-5" />}
      </button>

      {open ? (
        <>
          <button
            type="button"
            className="mobile-scrim"
            aria-label="Close menu overlay"
            onClick={() => setOpen(false)}
          />
          <aside className={cn("mobile-panel", open && "is-open")} aria-label="Menu">
            <div className="border-b border-[var(--line)] px-4 py-4">
              <p className="truncate text-[13px] text-ink">{email}</p>
              <p className="mt-1 text-[12px] text-muted">{credits.toLocaleString()} credits</p>
            </div>
            <nav className="flex-1 space-y-1 overflow-auto p-3">
              <Link href="/studio" className="sb-item" onClick={() => setOpen(false)}>
                Home
              </Link>
              <p className="sb-group">Create</p>
              {STUDIO_CREATE.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn("sb-item", pathname.startsWith(item.href) && "is-active")}
                  onClick={() => setOpen(false)}
                >
                  {item.label}
                </Link>
              ))}
              <p className="sb-group">Library</p>
              {STUDIO_LIBRARY.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn("sb-item", pathname.startsWith(item.href) && "is-active")}
                  onClick={() => setOpen(false)}
                >
                  {item.label}
                </Link>
              ))}
              <p className="sb-group">Account</p>
              {STUDIO_ACCOUNT.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="sb-item"
                  onClick={() => setOpen(false)}
                >
                  {item.label}
                </Link>
              ))}
              <button type="button" className="sb-item w-full" onClick={logout}>
                Sign out
              </button>
            </nav>
            <div className="border-t border-[var(--line)] p-3 text-[12px] text-muted">
              <Link href="/help" className="mr-3 hover:text-ink">
                Help
              </Link>
              <Link href="/support" className="mr-3 hover:text-ink">
                Support
              </Link>
              <Link href="/" className="hover:text-ink">
                Website
              </Link>
            </div>
          </aside>
        </>
      ) : null}
    </>
  );
}
