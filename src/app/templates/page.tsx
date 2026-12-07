import Link from "next/link";

import { MarketingShell } from "@/components/site/marketing-shell";

const TEMPLATES = [
  { title: "Product demo", body: "Lift, show label, demonstrate use in one take." },
  { title: "Unboxing", body: "Parcel open, first look, handheld reaction." },
  { title: "Morning routine", body: "Bathroom counter, soft window light, natural pace." },
  { title: "Try-on", body: "Mirror framing for clothing, abayas or accessories." },
  { title: "Hair care", body: "Close product + application beat with readable packaging." },
  { title: "Café lifestyle", body: "Outdoor café table, product in hands, ambient motion." },
];

export const metadata = { title: "UGC Templates" };

export default function TemplatesPage() {
  return (
    <MarketingShell>
      <main className="mx-auto max-w-4xl px-5 pb-20 pt-10 md:px-8">
        <p className="flex items-center gap-2 text-[12px] font-medium uppercase tracking-[0.14em] text-accent-ink">
          <span className="size-1.5 rounded-full bg-accent" />
          UGC Templates
        </p>
        <h1 className="mt-3 text-[clamp(2rem,4vw,2.75rem)] font-medium tracking-[-0.03em]">
          UGC templates to start from.
        </h1>
        <p className="mt-4 max-w-2xl text-[15px] text-muted">
          Pick a format, swap in your product from Assets, adjust the brief, then generate with a
          verified model.
        </p>
        <div className="mt-10 grid gap-3 sm:grid-cols-2">
          {TEMPLATES.map((template) => (
            <Link
              key={template.title}
              href="/signup"
              className="rounded-[20px] border border-[var(--line)] bg-[var(--s2)] p-5 transition hover:border-[var(--line-3)]"
            >
              <h2 className="text-[17px] font-medium">{template.title}</h2>
              <p className="mt-2 text-[14px] text-muted">{template.body}</p>
            </Link>
          ))}
        </div>
      </main>
    </MarketingShell>
  );
}
