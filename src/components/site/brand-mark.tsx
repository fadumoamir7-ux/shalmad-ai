import Link from "next/link";

import { cn } from "@/lib/utils";

/** Original SHALMAD mark — motif language aligned with reference (dot + monogram), not a logo copy. */
export function BrandMark({
  href = "/",
  className,
  compact = false,
  wordClassName,
}: {
  href?: string;
  className?: string;
  compact?: boolean;
  wordClassName?: string;
}) {
  return (
    <Link
      href={href}
      className={cn("inline-flex items-center gap-2", className)}
      aria-label="SHALMAD AI home"
    >
      <svg
        className="size-7 shrink-0"
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <rect width="24" height="24" rx="7" fill={wordClassName ? "#111111" : "#f3f3f4"} />
        <text
          x="12"
          y="16.5"
          textAnchor="middle"
          fontSize="12"
          fontWeight="700"
          fill={wordClassName ? "#ffffff" : "#0e0e10"}
          fontFamily="Geist, Inter, ui-sans-serif, system-ui, sans-serif"
        >
          S
        </text>
        <circle cx="17.2" cy="6.8" r="1.7" fill="#EF5A2A" />
      </svg>
      {!compact ? (
        <span
          className={cn(
            "text-[15px] font-medium tracking-tight text-[#f3f3f4]",
            wordClassName,
          )}
        >
          SHALMAD
          <span className={cn("font-normal text-[#9e9ea4]", wordClassName ? "muted-ai" : undefined)}>
            {" "}
            AI
          </span>
        </span>
      ) : null}
    </Link>
  );
}
