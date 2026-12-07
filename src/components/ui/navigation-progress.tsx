"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

function NavigationProgressInner({ className }: { className?: string }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [phase, setPhase] = useState<"idle" | "loading" | "done">("idle");
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const doneTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const routeKey = `${pathname}?${searchParams?.toString() || ""}`;
  const prevRoute = useRef(routeKey);

  function clearTimers() {
    if (hideTimer.current) clearTimeout(hideTimer.current);
    if (doneTimer.current) clearTimeout(doneTimer.current);
    hideTimer.current = null;
    doneTimer.current = null;
  }

  function start() {
    clearTimers();
    setPhase("loading");
  }

  function complete() {
    setPhase("done");
    hideTimer.current = setTimeout(() => setPhase("idle"), 320);
  }

  useEffect(() => {
    function onClick(event: MouseEvent) {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

      const anchor = (event.target as HTMLElement | null)?.closest("a");
      if (!anchor) return;

      const href = anchor.getAttribute("href");
      if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) {
        return;
      }
      if (anchor.target && anchor.target !== "_self") return;
      if (anchor.hasAttribute("download")) return;

      try {
        const url = new URL(href, window.location.href);
        if (url.origin !== window.location.origin) return;
        const next = `${url.pathname}${url.search}`;
        const current = `${window.location.pathname}${window.location.search}`;
        if (next === current) return;
        start();
      } catch {
        // ignore
      }
    }

    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  useEffect(() => {
    if (prevRoute.current === routeKey) return;
    prevRoute.current = routeKey;
    doneTimer.current = setTimeout(() => complete(), 80);
    return () => {
      if (doneTimer.current) clearTimeout(doneTimer.current);
    };
  }, [routeKey]);

  useEffect(() => () => clearTimers(), []);

  if (phase === "idle") return null;

  return (
    <div
      aria-hidden
      className={cn(
        "pointer-events-none fixed inset-x-0 top-0 z-[100] h-[2px] bg-transparent",
        className,
      )}
    >
      <div
        className={cn(
          "h-full bg-slate-900 shadow-[0_0_8px_rgba(15,23,42,0.35)]",
          phase === "loading" && "nav-progress-run",
          phase === "done" && "w-full transition-[width,opacity] duration-200 ease-out",
        )}
      />
    </div>
  );
}

export function NavigationProgress({ className }: { className?: string }) {
  return (
    <Suspense fallback={null}>
      <NavigationProgressInner className={className} />
    </Suspense>
  );
}
