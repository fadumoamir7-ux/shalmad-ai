"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";

import { cn } from "@/lib/utils";

export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogClose = DialogPrimitive.Close;

export function DialogContent({
  className,
  children,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Content>) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-slate-900/25 backdrop-blur-[2px] transition-opacity duration-200 data-[state=open]:opacity-100 data-[state=closed]:opacity-0" />
      <DialogPrimitive.Content
        className={cn(
          // Portals render outside .admin-root — lock light SaaS tokens so inputs/buttons match.
          "[--background:#ffffff] [--foreground:#0f172a] [--card:#ffffff] [--muted-foreground:#64748b] [--muted-bg:#eef0f4] [--border:rgba(15,23,42,0.08)] [--input:rgba(15,23,42,0.12)] [--ring:#0f172a] [--primary:#0f172a] [--primary-foreground:#ffffff] [--secondary:#eef0f4] [--secondary-foreground:#0f172a] [--accent-ui:#eef0f4] [--accent-ui-foreground:#0f172a] [--destructive:#b3261e] [--destructive-foreground:#ffffff]",
          "fixed left-1/2 top-1/2 z-50 w-[min(420px,calc(100%-2rem))] -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-slate-200/90 bg-white p-6 text-slate-900 shadow-[0_24px_64px_-24px_rgba(15,23,42,0.35)] outline-none transition duration-200 data-[state=open]:opacity-100 data-[state=closed]:opacity-0 data-[state=open]:scale-100 data-[state=closed]:scale-[0.98]",
          className,
        )}
        {...props}
      >
        {children}
        <DialogPrimitive.Close className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700">
          <X className="size-4" />
          <span className="sr-only">Close</span>
        </DialogPrimitive.Close>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}

export function DialogIcon({
  className,
  tone = "neutral",
  children,
}: {
  className?: string;
  tone?: "neutral" | "brand" | "success" | "warning" | "danger";
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "mb-4 grid size-12 place-items-center rounded-full",
        tone === "neutral" && "bg-slate-100 text-slate-700",
        tone === "brand" && "bg-[rgba(239,90,42,0.12)] text-[var(--accent,#ef5a2a)]",
        tone === "success" && "bg-emerald-50 text-emerald-600",
        tone === "warning" && "bg-amber-50 text-amber-600",
        tone === "danger" && "bg-red-50 text-red-500",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function DialogHeader({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("mb-4 grid gap-1.5 pr-8", className)} {...props} />;
}

export function DialogTitle({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Title>) {
  return (
    <DialogPrimitive.Title
      className={cn("text-[17px] font-semibold tracking-tight text-slate-900", className)}
      {...props}
    />
  );
}

export function DialogDescription({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Description>) {
  return (
    <DialogPrimitive.Description
      className={cn("text-[13.5px] leading-relaxed text-slate-500", className)}
      {...props}
    />
  );
}

export function DialogFooter({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end", className)}
      {...props}
    />
  );
}
