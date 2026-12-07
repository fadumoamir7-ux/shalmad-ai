import { getCurrentUser } from "@/server/auth/session";
import { getWalletBalance } from "@/server/credits/wallet";
import { isMongoConfigured } from "@/server/db/mongoose";
import { envPresence } from "@/server/env";
import { EmptyState } from "@/components/app/empty-state";

export const instant = false;

export default async function SettingsPage() {
  const user = await getCurrentUser();
  if (!user || !isMongoConfigured()) {
    return (
      <EmptyState
        title="Sign in required"
        description="Account settings need a valid session and MongoDB configuration."
        actionHref="/signin"
        actionLabel="Sign in"
      />
    );
  }

  const wallet = await getWalletBalance(user.id);
  const presence = envPresence();

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-[28px] font-medium tracking-[-0.03em]">Settings</h1>
      <div className="mt-6 space-y-3">
        <div className="rounded-[16px] border border-[var(--line)] bg-[var(--s2)] p-4">
          <p className="text-[12px] uppercase tracking-[0.08em] text-faint">Profile</p>
          <p className="mt-2 text-[15px]">{user.name}</p>
          <p className="text-[14px] text-muted">{user.email}</p>
          <p className="mt-1 text-[13px] text-faint">Role: {user.role}</p>
        </div>
        <div className="rounded-[16px] border border-[var(--line)] bg-[var(--s2)] p-4">
          <p className="text-[12px] uppercase tracking-[0.08em] text-faint">Credits</p>
          <p className="mt-2 text-[28px] font-medium">{wallet.balance}</p>
          <p className="text-[13px] text-muted">No checkout in this build. Admins can grant credits.</p>
        </div>
        <div className="rounded-[16px] border border-[var(--line)] bg-[var(--s2)] p-4">
          <p className="text-[12px] uppercase tracking-[0.08em] text-faint">Integrations</p>
          <ul className="mt-2 space-y-1 text-[14px] text-ink-2">
            <li>MongoDB: {presence.mongodb ? "configured" : "missing"}</li>
            <li>OpenRouter: {presence.openrouter ? "configured" : "missing"}</li>
            <li>R2: {presence.r2 ? "configured" : "missing"}</li>
            <li>Auth secret: {presence.authSecret ? "configured" : "missing"}</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
