import { getCurrentUser } from "@/server/auth/session";
import { getWalletBalance } from "@/server/credits/wallet";
import { connectMongo, isMongoConfigured } from "@/server/db/mongoose";
import { GenerationModel } from "@/server/db/models/generation";

export const instant = false;

export default async function StudioUsagePage() {
  const user = await getCurrentUser();
  if (!user || !isMongoConfigured()) {
    return <div className="studio-empty">Sign in required.</div>;
  }

  await connectMongo();
  const [wallet, generationCount] = await Promise.all([
    getWalletBalance(user.id),
    GenerationModel.countDocuments({ ownerId: user.id, deletedAt: null }),
  ]);

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="studio-page-title">Usage</h1>
      <p className="studio-page-sub">One credit balance across tools. No checkout in this build.</p>
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <div className="studio-panel">
          <p className="text-[12px] uppercase tracking-[0.08em] text-faint">Credits left</p>
          <p className="mt-2 text-[32px] font-medium">{wallet.balance}</p>
        </div>
        <div className="studio-panel">
          <p className="text-[12px] uppercase tracking-[0.08em] text-faint">Generations</p>
          <p className="mt-2 text-[32px] font-medium">{generationCount}</p>
        </div>
      </div>
    </div>
  );
}
