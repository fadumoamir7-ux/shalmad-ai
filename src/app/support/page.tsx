import { MarketingShell } from "@/components/site/marketing-shell";

export const metadata = { title: "Support" };

export default function SupportPage() {
  return (
    <MarketingShell>
      <main className="mx-auto max-w-3xl px-5 pb-20 pt-10 md:px-8">
        <h1 className="text-[clamp(2rem,4vw,2.75rem)] font-medium tracking-[-0.03em]">
          Contact support
        </h1>
        <p className="mt-4 text-[15px] text-muted">
          Prefer a form? Use{" "}
          <a href="/contact" className="text-ink hover:underline">
            Contact
          </a>
          . Or email{" "}
          <a href="mailto:support@shalmad.ai" className="text-ink hover:underline">
            support@shalmad.ai
          </a>{" "}
          with your account email and a short description of the issue. Do not send passwords or API
          keys.
        </p>
      </main>
    </MarketingShell>
  );
}
