import Link from "next/link";

import { MarketingShell } from "@/components/site/marketing-shell";
import { FAQ_ITEMS } from "@/lib/marketing-content";

export const metadata = { title: "Help" };

export default function HelpPage() {
  return (
    <MarketingShell>
      <main className="mx-auto max-w-3xl px-5 pb-20 pt-10 md:px-8">
        <h1 className="text-[clamp(2rem,4vw,2.75rem)] font-medium tracking-[-0.03em]">Help & FAQ</h1>
        <div className="mt-8 space-y-3">
          {FAQ_ITEMS.map((item) => (
            <details
              key={item.q}
              className="rounded-[16px] border border-[var(--line)] bg-[var(--s2)] px-4 py-3"
            >
              <summary className="cursor-pointer text-[15px] font-medium">{item.q}</summary>
              <p className="mt-2 text-[14px] text-muted">{item.a}</p>
            </details>
          ))}
        </div>
        <p className="mt-8 text-[14px] text-muted">
          Need more help?{" "}
          <Link href="/contact" className="text-ink hover:underline">
            Contact us
          </Link>
          .
        </p>
      </main>
    </MarketingShell>
  );
}
