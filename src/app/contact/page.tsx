import { ContactForm } from "@/components/site/contact-form";
import { MarketingShell } from "@/components/site/marketing-shell";

export const metadata = {
  title: "Contact",
  description: "Contact the SHALMAD AI team.",
};

export default function ContactPage() {
  return (
    <MarketingShell>
      <main className="mx-auto max-w-3xl px-5 pb-20 pt-10 md:px-8">
        <h1 className="text-[clamp(2rem,4vw,2.75rem)] font-medium tracking-[-0.03em]">
          Contact
        </h1>
        <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-muted">
          Questions about plans, credits, or production workflows? Send a message and our team will
          follow up by email.
        </p>
        <ContactForm />
      </main>
    </MarketingShell>
  );
}
