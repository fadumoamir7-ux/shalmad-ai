"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Clapperboard,
  FolderKanban,
  History,
  ImageIcon,
  LayoutDashboard,
  Library,
  LogOut,
  MessageSquare,
  Move,
  Package,
  Settings,
  Shield,
  Sparkles,
  Video,
  Wand2,
} from "lucide-react";

import type { UserRole } from "@/lib/user-roles";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/app", label: "Overview", icon: LayoutDashboard },
  { href: "/app/director", label: "AI Director", icon: Wand2 },
  { href: "/app/chat", label: "AI Chat", icon: MessageSquare },
  { href: "/app/text-to-video", label: "Text to Video", icon: Video },
  { href: "/app/image-to-video", label: "Image to Video", icon: Clapperboard },
  { href: "/app/product-ugc", label: "Product UGC", icon: Package },
  { href: "/app/ai-image", label: "AI Image", icon: ImageIcon },
  { href: "/app/motion-control", label: "Motion Control", icon: Move },
  { href: "/app/projects", label: "My Projects", icon: FolderKanban },
  { href: "/app/assets", label: "Assets", icon: Sparkles },
  { href: "/app/history", label: "History", icon: History },
  { href: "/app/models", label: "Model Library", icon: Library },
  { href: "/app/settings", label: "Settings", icon: Settings },
];

export function AppSidebar({
  role,
  email,
}: {
  role: UserRole;
  email: string;
}) {
  const pathname = usePathname();
  const router = useRouter();

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/signin");
    router.refresh();
  }

  return (
    <aside className="flex h-full w-[248px] shrink-0 flex-col border-r border-[var(--line)] bg-[var(--s1)]">
      <div className="border-b border-[var(--line)] px-4 py-4">
        <Link href="/" className="inline-flex items-center gap-2">
          <span className="relative grid size-7 place-items-center rounded-[10px] bg-ink text-on-ink">
            <span className="absolute left-1.5 top-1 size-1.5 rounded-full bg-accent" />
            <span className="text-[13px] font-semibold">S</span>
          </span>
          <span className="text-[14px] font-medium">
            SHALMAD <span className="text-muted">AI</span>
          </span>
        </Link>
        <p className="mt-3 truncate text-[12px] text-faint" title={email}>
          {email}
        </p>
        <p className="mt-1 text-[11px] uppercase tracking-[0.08em] text-muted">{role}</p>
      </div>
      <nav className="flex-1 space-y-0.5 overflow-y-auto p-2" aria-label="Studio">
        {LINKS.map((item) => {
          const Icon = item.icon;
          const active =
            item.href === "/app" ? pathname === "/app" : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-2.5 rounded-[12px] px-3 py-2 text-[13.5px] transition",
                active
                  ? "bg-[var(--s4)] text-ink"
                  : "text-muted hover:bg-[var(--s3)] hover:text-ink",
              )}
            >
              <Icon className="size-4 shrink-0" />
              {item.label}
            </Link>
          );
        })}
        {role === "admin" ? (
          <Link
            href="/admin"
            className={cn(
              "flex items-center gap-2.5 rounded-[12px] px-3 py-2 text-[13.5px] transition",
              pathname.startsWith("/admin")
                ? "bg-[var(--s4)] text-ink"
                : "text-muted hover:bg-[var(--s3)] hover:text-ink",
            )}
          >
            <Shield className="size-4 shrink-0" />
            Admin
          </Link>
        ) : null}
      </nav>
      <div className="border-t border-[var(--line)] p-2">
        <button
          type="button"
          onClick={logout}
          className="flex w-full items-center gap-2.5 rounded-[12px] px-3 py-2 text-[13.5px] text-muted hover:bg-[var(--s3)] hover:text-ink"
        >
          <LogOut className="size-4" />
          Log out
        </button>
      </div>
    </aside>
  );
}
