"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  Clapperboard,
  Home,
  ImageIcon,
  Layers,
  LogOut,
  Move,
  PanelLeft,
  Plug,
  Plus,
  RefreshCcw,
  Search,
  Settings,
  User,
  Users,
  History,
} from "lucide-react";
import { useState } from "react";

import { BrandMark } from "@/components/site/brand-mark";
import {
  STUDIO_ACCOUNT,
  STUDIO_CREATE,
  STUDIO_LIBRARY,
} from "@/lib/studio-nav";
import { cn } from "@/lib/utils";

const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  motion: Move,
  remix: RefreshCcw,
  generations: History,
  characters: Users,
  assets: Layers,
  connectors: Plug,
  usage: Activity,
  profile: User,
  settings: Settings,
};

function isActive(pathname: string, href: string, route: string) {
  if (route === "home") return pathname === "/studio";
  if (route === "settings") return pathname.startsWith("/studio/profile");
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function StudioSidebar({
  email,
  credits,
}: {
  email: string;
  credits: number;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [accountOpen, setAccountOpen] = useState(false);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/signin?next=/studio");
    router.refresh();
  }

  return (
    <aside className="sidebar" id="sidebar" aria-label="Studio navigation">
      <div className="sb-top">
        <BrandMark href="/studio" className="sb-logo" />
        <button type="button" className="sb-collapse" aria-label="Collapse sidebar" title="Collapse">
          <PanelLeft className="size-4" />
        </button>
      </div>

      <Link href="/studio?new=1" className="sb-new">
        <Plus className="size-4" />
        <span className="sb-label">New creation</span>
        <span className="kbd">N</span>
      </Link>
      <button type="button" className="sb-search" aria-label="Search chats and pages">
        <Search className="size-4" />
        <span className="sb-label">Search</span>
      </button>

      <nav className="sb-nav" aria-label="Primary">
        <Link
          href="/studio"
          className={cn("sb-item", isActive(pathname, "/studio", "home") && "is-active")}
          data-route="home"
        >
          <Home className="size-4" />
          <span className="sb-label">Home</span>
        </Link>

        <div className="sb-group">
          <span>Create</span>
        </div>
        {STUDIO_CREATE.map((item) => {
          const Icon = ICONS[item.route] || ImageIcon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn("sb-item", isActive(pathname, item.href, item.route) && "is-active")}
              data-route={item.route}
            >
              <Icon className="size-4" />
              <span className="sb-label">{item.label}</span>
            </Link>
          );
        })}

        <div className="sb-group">
          <span>Library</span>
        </div>
        {STUDIO_LIBRARY.map((item) => {
          const Icon = ICONS[item.route] || Layers;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn("sb-item", isActive(pathname, item.href, item.route) && "is-active")}
              data-route={item.route}
            >
              <Icon className="size-4" />
              <span className="sb-label">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="sb-bottom">
        <button
          type="button"
          className="sb-acct"
          id="userBtn"
          aria-haspopup="menu"
          aria-expanded={accountOpen}
          aria-label="Account"
          onClick={() => setAccountOpen((v) => !v)}
        >
          <span className="sb-who" title={email}>
            {email}
          </span>
          <span className="sb-credits">{credits.toLocaleString()} credits</span>
        </button>
        {accountOpen ? (
          <div className="sb-acct-menu" role="menu">
            {STUDIO_ACCOUNT.map((item) => {
              const Icon = ICONS[item.route] || User;
              return (
                <Link key={item.href} href={item.href} role="menuitem">
                  <Icon className="size-4" />
                  {item.label}
                </Link>
              );
            })}
            <button type="button" onClick={logout} role="menuitem">
              <LogOut className="size-4" />
              Sign out
            </button>
          </div>
        ) : null}
      </div>
    </aside>
  );
}
