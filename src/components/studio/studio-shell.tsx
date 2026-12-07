import Link from "next/link";
import { redirect } from "next/navigation";
import { Plus } from "lucide-react";

import { BrandMark } from "@/components/site/brand-mark";
import { StudioMobileNav } from "@/components/studio/studio-mobile-nav";
import { StudioSidebar } from "@/components/studio/studio-sidebar";
import { getCurrentUser } from "@/server/auth/session";
import { getWalletBalance } from "@/server/credits/wallet";
import { isMongoConfigured } from "@/server/db/mongoose";

export async function StudioShell({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/signin?next=/studio");
  }

  const credits =
    isMongoConfigured() ? (await getWalletBalance(user.id)).balance : 0;

  return (
    <div className="app-shell">
      <StudioSidebar email={user.email} credits={credits} />
      <div className="studio-main">
        <header className="m-nav" id="mNav">
          <div className="m-nav-bar">
            <StudioMobileNav email={user.email} credits={credits} />
            <BrandMark href="/studio" compact className="m-nav-logo" />
            <div className="m-nav-actions" style={{ marginLeft: "auto", display: "flex", gap: 8 }}>
              <Link href="/studio/profile" className="m-credits" aria-label="Credits">
                {credits.toLocaleString()}
              </Link>
              <Link href="/studio?new=1" className="m-create" aria-label="Create">
                <Plus className="size-4" />
              </Link>
            </div>
          </div>
        </header>
        <div className="studio-content">{children}</div>
      </div>
    </div>
  );
}
