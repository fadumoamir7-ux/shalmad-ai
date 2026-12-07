"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  LogOut,
  Menu,
  Moon,
  Search,
  Settings,
  Sparkles,
} from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { ADMIN_NAV } from "@/lib/admin-nav";
import { cn } from "@/lib/utils";

function BrandMark({ compact }: { compact?: boolean }) {
  return (
    <div className={cn("flex items-center gap-2.5 px-1", compact && "justify-center")}>
      <div className="grid size-8 place-items-center rounded-xl bg-slate-900 text-[13px] font-semibold text-white shadow-sm">
        S
      </div>
      {!compact ? (
        <div className="min-w-0 leading-tight">
          <div className="truncate text-[14px] font-semibold tracking-tight text-slate-900">
            SHALMAD
          </div>
          <div className="truncate text-[11px] text-slate-500">Admin console</div>
        </div>
      ) : null}
    </div>
  );
}

function NavLinks({
  pathname,
  query,
  onNavigate,
}: {
  pathname: string;
  query: string;
  onNavigate?: () => void;
}) {
  const q = query.trim().toLowerCase();

  return (
    <nav className="flex flex-col gap-4 px-2 pb-4">
      {ADMIN_NAV.map((group) => {
        const items = group.items.filter(
          (item) => !q || item.label.toLowerCase().includes(q) || group.section.toLowerCase().includes(q),
        );
        if (!items.length) return null;
        return (
          <div key={group.section}>
            <div className="mb-1.5 px-2.5 text-[10.5px] font-medium uppercase tracking-[0.08em] text-slate-400">
              {group.section}
            </div>
            <div className="grid gap-0.5">
              {items.map((item) => {
                const active =
                  item.href === "/admin"
                    ? pathname === "/admin"
                    : pathname === item.href || pathname.startsWith(`${item.href}/`);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onNavigate}
                    className={cn(
                      "flex items-center gap-2.5 rounded-full px-3 py-2 text-[13.5px] font-medium transition-colors",
                      active
                        ? "bg-slate-900 text-white shadow-sm"
                        : "text-slate-600 hover:bg-slate-200/70 hover:text-slate-900",
                    )}
                  >
                    <Icon className="size-4 shrink-0 opacity-90" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        );
      })}
    </nav>
  );
}

function SidebarChrome({
  pathname,
  admin,
  navQuery,
  setNavQuery,
  onNavigate,
  onSignOut,
}: {
  pathname: string;
  admin: { email: string; username: string; name: string };
  navQuery: string;
  setNavQuery: (v: string) => void;
  onNavigate?: () => void;
  onSignOut: () => void;
}) {
  const initials = (admin.name || admin.username || admin.email || "SA")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="flex h-full flex-col">
      <div className="px-3 pb-3 pt-4">
        <BrandMark />
      </div>

      <div className="px-3 pb-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-slate-400" />
          <Input
            value={navQuery}
            onChange={(e) => setNavQuery(e.target.value)}
            placeholder="Search navigation…"
            className="h-9 rounded-full border-slate-200/80 bg-white pl-9 text-[13px] shadow-none"
          />
        </div>
      </div>

      <ScrollArea className="flex-1 px-1">
        <NavLinks pathname={pathname} query={navQuery} onNavigate={onNavigate} />
      </ScrollArea>

      <div className="mt-auto border-t border-slate-200/80 p-3">
        <div className="flex items-center gap-2.5 rounded-2xl bg-white/80 p-2 shadow-sm ring-1 ring-slate-200/70">
          <Avatar className="size-9">
            <AvatarFallback className="bg-slate-900 text-[11px] text-white">
              {initials}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[12.5px] font-medium text-slate-900">
              {admin.username || admin.name}
            </div>
            <div className="truncate text-[11px] text-slate-500">{admin.email}</div>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-8 shrink-0 text-slate-500 hover:text-slate-900"
                aria-label="Account menu"
              >
                <Settings className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel className="font-normal">
                <div className="truncate text-sm font-medium">{admin.name}</div>
                <div className="truncate text-xs text-muted-foreground">{admin.email}</div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link href="/admin/settings">
                  <Settings />
                  Settings
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => onSignOut()}>
                <LogOut />
                Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </div>
  );
}

export function AdminShell({
  children,
  admin,
}: {
  children: React.ReactNode;
  admin: { email: string; username: string; name: string };
  title?: string;
  breadcrumbs?: { label: string; href?: string }[];
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [navQuery, setNavQuery] = useState("");

  const initials = useMemo(
    () => (admin.name || admin.username || admin.email || "SA").slice(0, 2).toUpperCase(),
    [admin],
  );

  async function signOut() {
    try {
      const res = await fetch("/api/auth/logout", { method: "POST" });
      if (!res.ok) {
        toast.error("Could not sign out.");
        return;
      }
      toast.success("Logged out successfully");
      router.replace("/signin");
      router.refresh();
    } catch {
      toast.error("Could not sign out.");
    }
  }

  return (
    <div className="admin-root flex min-h-dvh text-foreground">
      <aside className="sticky top-0 z-40 hidden h-dvh w-[260px] shrink-0 border-r border-[var(--sidebar-border)] bg-[var(--sidebar)] md:flex md:flex-col">
        <SidebarChrome
          pathname={pathname}
          admin={admin}
          navQuery={navQuery}
          setNavQuery={setNavQuery}
          onSignOut={() => void signOut()}
        />
      </aside>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent
          side="left"
          className="w-[300px] border-[var(--sidebar-border)] bg-[var(--sidebar)] p-0"
        >
          <SheetHeader className="sr-only">
            <SheetTitle>Admin navigation</SheetTitle>
          </SheetHeader>
          <SidebarChrome
            pathname={pathname}
            admin={admin}
            navQuery={navQuery}
            setNavQuery={setNavQuery}
            onNavigate={() => setMobileOpen(false)}
            onSignOut={() => void signOut()}
          />
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 grid h-14 grid-cols-[1fr_auto_1fr] items-center gap-3 border-b border-border/80 bg-white/75 px-4 backdrop-blur-xl md:px-6">
          <div className="flex items-center">
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="size-9 rounded-full border-slate-200 bg-white md:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
            >
              <Menu className="size-4" />
            </Button>
          </div>

          <div className="relative hidden w-[min(420px,46vw)] sm:block">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <Input
              className="h-10 rounded-full border-slate-200/90 bg-white pl-10 pr-14 text-[13.5px] shadow-sm"
              placeholder="Search admin…"
              aria-label="Search"
            />
            <kbd className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-medium text-slate-500 sm:inline">
              ⌘K
            </kbd>
          </div>

          <div className="flex items-center justify-end gap-1.5">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-9 rounded-full text-slate-500"
              aria-label="Theme"
            >
              <Moon className="size-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-9 rounded-full text-slate-500"
              aria-label="Notifications"
            >
              <Bell className="size-4" />
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="relative ml-0.5 rounded-full outline-none ring-offset-background focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Avatar className="size-9 ring-2 ring-white">
                    <AvatarFallback className="bg-slate-900 text-[11px] text-white">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                  <span className="absolute -right-0.5 -top-0.5 grid size-4 place-items-center rounded-full bg-slate-900 text-[9px] font-semibold text-white">
                    A
                  </span>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="font-normal">
                  <div className="truncate text-sm font-medium">{admin.name}</div>
                  <div className="truncate text-xs text-muted-foreground">{admin.email}</div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/admin/settings">
                    <Sparkles />
                    Console settings
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => void signOut()}>
                  <LogOut />
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <div className="mx-auto w-full max-w-[1180px] flex-1 px-4 py-7 pb-14 md:px-8">
          {children}
        </div>
      </div>
    </div>
  );
}
