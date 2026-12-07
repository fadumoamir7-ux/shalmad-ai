import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";

export function MarketingShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="landing relative flex min-h-full flex-1 flex-col overflow-x-clip">
      <SiteHeader />
      <div className="relative z-10 flex flex-1 flex-col pt-0">{children}</div>
      <div className="relative z-10">
        <SiteFooter />
      </div>
    </div>
  );
}
