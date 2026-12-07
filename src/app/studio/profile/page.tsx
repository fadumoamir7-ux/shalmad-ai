import { getCurrentUser } from "@/server/auth/session";
import { getWalletBalance } from "@/server/credits/wallet";
import { isMongoConfigured } from "@/server/db/mongoose";
import { envPresence } from "@/server/env";

export const instant = false;

export default async function StudioProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const user = await getCurrentUser();
  const params = await searchParams;
  const settingsTab = params.tab === "settings";

  if (!user || !isMongoConfigured()) {
    return <div className="studio-empty">Sign in required.</div>;
  }

  const wallet = await getWalletBalance(user.id);
  const presence = envPresence();

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="studio-page-title">{settingsTab ? "Settings" : "Profile"}</h1>
      <p className="studio-page-sub">
        Customer account details. Role is assigned by the system — not chosen on signup.
      </p>

      <div className="mt-6 space-y-3">
        <div className="studio-panel">
          <p className="text-[12px] uppercase tracking-[0.08em] text-faint">Account</p>
          <p className="mt-2 text-[15px]">{user.name}</p>
          <p className="text-[14px] text-muted">{user.email}</p>
          <p className="mt-1 text-[13px] text-faint">Role: {user.role}</p>
        </div>
        <div className="studio-panel">
          <p className="text-[12px] uppercase tracking-[0.08em] text-faint">Credits</p>
          <p className="mt-2 text-[28px] font-medium">{wallet.balance}</p>
          <p className="text-[13px] text-muted">
            Buy credits is shown on Hufan with EVC Plus. This build has no checkout — ask an admin
            to grant credits.
          </p>
        </div>
        {settingsTab ? (
          <div className="studio-panel">
            <p className="text-[12px] uppercase tracking-[0.08em] text-faint">Integrations</p>
            <ul className="mt-2 space-y-1 text-[14px] text-ink-2">
              <li>MongoDB: {presence.mongodb ? "configured" : "missing"}</li>
              <li>OpenRouter: {presence.openrouter ? "configured" : "missing"}</li>
              <li>R2: {presence.r2 ? "configured" : "missing"}</li>
            </ul>
          </div>
        ) : null}
      </div>
    </div>
  );
}
