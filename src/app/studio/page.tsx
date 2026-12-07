import { Suspense } from "react";

import { StudioHomeWorkspace } from "@/components/studio/studio-home-workspace";
import { getCurrentUser } from "@/server/auth/session";
import { getWalletBalance } from "@/server/credits/wallet";
import { isMongoConfigured } from "@/server/db/mongoose";

export const instant = false;

export const metadata = {
  title: "Studio",
};

export default async function StudioHomePage() {
  const user = await getCurrentUser();
  const credits =
    user && isMongoConfigured() ? (await getWalletBalance(user.id)).balance : 0;

  return (
    <Suspense
      fallback={
        <div className="home-composer">
          <p className="studio-page-sub text-center">Loading studio…</p>
        </div>
      }
    >
      <StudioHomeWorkspace credits={credits} />
    </Suspense>
  );
}
