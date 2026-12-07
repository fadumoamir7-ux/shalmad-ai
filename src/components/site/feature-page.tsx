import Link from "next/link";

import { MarketingShell } from "@/components/site/marketing-shell";

export function FeaturePage(props: {
  eyebrow: string;
  title: string;
  summary: string;
  steps: readonly string[];
}) {
  return (
    <MarketingShell>
      <main className="mx-auto w-full max-w-3xl px-5 pb-20 pt-10 md:px-8">
        <p className="text-[13px] text-faint">
          <Link href="/" className="hover:text-ink">
            Home
          </Link>{" "}
          / {props.eyebrow}
        </p>
        <p className="mt-8 flex items-center gap-2 text-[12px] font-medium uppercase tracking-[0.14em] text-accent-ink">
          <span className="size-1.5 rounded-full bg-accent" />
          {props.eyebrow}
        </p>
        <h1 className="mt-3 text-[clamp(2rem,4vw,2.75rem)] font-medium leading-[1.1] tracking-[-0.03em]">
          {props.title}
        </h1>
        <p className="mt-4 text-[15px] leading-relaxed text-muted">{props.summary}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/signup"
            className="inline-flex h-[38px] items-center rounded-full bg-ink px-[17px] text-[13px] font-medium text-on-ink"
          >
            Start creating
          </Link>
          <Link
            href="/pricing"
            className="inline-flex h-[38px] items-center rounded-full border border-[var(--line-2)] px-[17px] text-[13px] font-medium text-ink"
          >
            See pricing
          </Link>
        </div>

        <ol className="mt-12 space-y-3">
          {props.steps.map((step, index) => (
            <li
              key={step}
              className="rounded-[16px] border border-[var(--line)] bg-[var(--s2)] px-4 py-4"
            >
              <p className="text-[12px] text-faint">{String(index + 1).padStart(2, "0")}</p>
              <p className="mt-1 text-[15px] text-ink-2">{step}</p>
            </li>
          ))}
        </ol>
      </main>
    </MarketingShell>
  );
}
