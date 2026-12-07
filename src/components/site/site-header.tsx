"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Moon, Search, X } from "lucide-react";
import { useState } from "react";

import { BrandMark } from "@/components/site/brand-mark";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/#top", label: "AI Chat" },
  { href: "/ai-video", label: "AI Video" },
  { href: "/image-to-video", label: "Image to Video" },
  { href: "/models", label: "Models" },
  { href: "/templates", label: "Templates" },
  { href: "/pricing", label: "Pricing" },
];

const MENU_LINKS = [
  ...NAV,
  { href: "/text-to-video", label: "Text to Video" },
  { href: "/product-ugc", label: "Product UGC" },
  { href: "/ai-image", label: "AI Image" },
  { href: "/motion-control", label: "Motion Control" },
  { href: "/help", label: "Help" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="site-nav">
      <div className="site-nav-inner">
        <BrandMark />

        <nav className="site-nav-links" aria-label="Primary">
          {NAV.map((item) => {
            const active =
              item.href !== "/#top" && pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn("site-nav-link", active && "is-active")}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="site-nav-actions">
          <button
            type="button"
            className="site-icon-btn"
            aria-label="Appearance"
            title="Dark"
          >
            <Moon className="size-4" />
          </button>
          <button
            type="button"
            className="site-icon-btn hidden sm:grid"
            aria-label="Search SHALMAD AI"
          >
            <Search className="size-4" />
          </button>
          <Link href="/signin" className="btn-ghost lg-only">
            Sign In
          </Link>
          <Link href="/signup" className="btn-primary-pill lg-only">
            Start Creating
          </Link>
          <Link href="/signup" className="btn-primary-pill sm-only">
            Start
          </Link>
          <button
            type="button"
            className="nav-burger"
            aria-expanded={open}
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      {open ? (
        <div className="nav-panel lg:hidden">
          {MENU_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
            >
              {item.label}
            </Link>
          ))}
          <div className="mt-3 grid grid-cols-2 gap-2 px-1 pb-1">
            <Link
              href="/signin"
              onClick={() => setOpen(false)}
              className="inline-flex h-10 items-center justify-center rounded-[12px] border border-[var(--line-2)] text-[13px] font-medium"
            >
              Sign In
            </Link>
            <Link
              href="/signup"
              onClick={() => setOpen(false)}
              className="inline-flex h-10 items-center justify-center rounded-[12px] bg-ink text-[13px] font-medium text-on-ink"
            >
              Create account
            </Link>
          </div>
        </div>
      ) : null}
    </header>
  );
}
