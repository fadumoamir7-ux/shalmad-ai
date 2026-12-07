import { PricingPlans } from "@/components/home/pricing-plans";
import { MarketingShell } from "@/components/site/marketing-shell";

export const metadata = { title: "Pricing" };

export default function PricingPage() {
  return (
    <MarketingShell>
      <main className="pt-24">
        <PricingPlans />
        <section className="sec" style={{ paddingTop: 0 }}>
          <div className="sec-inner" style={{ maxWidth: 640 }}>
            <h2 className="h2">Credits without checkout.</h2>
            <p className="lead">
              SHALMAD AI tracks a credit wallet for generation metering. This build
              intentionally includes no payment gateway. Admins can grant credits when
              configured. Failed generations refund reserved credits exactly once.
            </p>
          </div>
        </section>
      </main>
    </MarketingShell>
  );
}
