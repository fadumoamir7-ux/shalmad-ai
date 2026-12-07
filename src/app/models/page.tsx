import Link from "next/link";

import { MarketingShell } from "@/components/site/marketing-shell";
import { MODEL_SHOWCASE } from "@/lib/marketing-content";

export const metadata = { title: "AI Models" };

export default function ModelsPage() {
  return (
    <MarketingShell>
      <main className="mx-auto max-w-4xl px-5 pb-20 pt-10 md:px-8">
        <p className="text-[13px] text-faint">
          <Link href="/" className="hover:text-ink">
            Home
          </Link>{" "}
          / AI Models
        </p>
        <p className="mt-8 flex items-center gap-2 text-[12px] font-medium uppercase tracking-[0.14em] text-accent-ink">
          <span className="size-1.5 rounded-full bg-accent" />
          AI Models
        </p>
        <h1 className="mt-3 text-[clamp(2rem,4vw,2.75rem)] font-medium tracking-[-0.03em]">
          The AI models behind SHALMAD AI.
        </h1>
        <p className="mt-4 max-w-2xl text-[15px] text-muted">
          The live Model Library is filled from OpenRouter capability checks. Marketing names below
          describe the families we target — nothing is enabled until the catalog verifies it.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/signup"
            className="inline-flex h-[38px] items-center rounded-full bg-ink px-[17px] text-[13px] font-medium text-on-ink"
          >
            Start creating
          </Link>
          <Link
            href="/app/models"
            className="inline-flex h-[38px] items-center rounded-full border border-[var(--line-2)] px-[17px] text-[13px]"
          >
            Open studio library
          </Link>
        </div>
        <div className="mt-10 grid gap-3">
          {MODEL_SHOWCASE.map((model) => (
            <article
              key={model.name}
              className="rounded-[20px] border border-[var(--line)] bg-[var(--s2)] p-5"
            >
              <p className="text-[12px] uppercase tracking-[0.08em] text-accent-ink">
                {model.modality}
              </p>
              <h2 className="mt-2 text-[18px] font-medium">{model.name}</h2>
              <p className="mt-2 text-[14px] text-muted">{model.note}</p>
            </article>
          ))}
        </div>
      </main>
    </MarketingShell>
  );
}
