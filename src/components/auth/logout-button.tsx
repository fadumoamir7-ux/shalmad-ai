"use client";

import { toast } from "sonner";

export function LogoutButton({ className }: { className?: string }) {
  return (
    <button
      type="button"
      className={
        className || "text-[13.5px] text-muted underline hover:text-ink"
      }
      onClick={async () => {
        try {
          const res = await fetch("/api/auth/logout", { method: "POST" });
          if (!res.ok) {
            toast.error("Could not sign out. Try again.");
            return;
          }
          toast.success("Logged out successfully");
          window.location.href = "/signin";
        } catch {
          toast.error("Could not sign out. Try again.");
        }
      }}
    >
      Sign out
    </button>
  );
}