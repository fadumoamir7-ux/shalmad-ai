import Link from "next/link";

import { getCurrentUser } from "@/server/auth/session";
import { connectMongo, isMongoConfigured } from "@/server/db/mongoose";
import { AssetModel } from "@/server/db/models/asset";

export const instant = false;

export default async function StudioAssetsPage() {
  const user = await getCurrentUser();
  if (!user || !isMongoConfigured()) {
    return <div className="studio-empty">Sign in required.</div>;
  }

  await connectMongo();
  const assets = await AssetModel.find({ ownerId: user.id, deletedAt: null })
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();

  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="studio-page-title">Assets</h1>
      <p className="studio-page-sub">
        Private product photos and references under your user path. No sample media.
      </p>
      {assets.length === 0 ? (
        <div className="studio-empty">
          No assets yet. Upload starts from Create tools once R2 credentials are set.{" "}
          <Link href="/studio/video" className="text-ink underline">
            Create video
          </Link>
        </div>
      ) : (
        <ul className="mt-6 grid gap-2 sm:grid-cols-2">
          {assets.map((asset) => (
            <li
              key={String(asset._id)}
              className="rounded-[14px] border border-[var(--line)] bg-[var(--s2)] px-4 py-3 text-[14px]"
            >
              <p className="text-ink">{asset.originalFilename || asset.r2Key}</p>
              <p className="mt-1 text-[12px] text-faint">{asset.mimeType || "file"}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
