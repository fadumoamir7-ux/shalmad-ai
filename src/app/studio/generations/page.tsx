import Link from "next/link";

import { getCurrentUser } from "@/server/auth/session";
import { connectMongo, isMongoConfigured } from "@/server/db/mongoose";
import { GenerationModel } from "@/server/db/models/generation";

export const instant = false;

export default async function StudioGenerationsPage() {
  const user = await getCurrentUser();
  if (!user || !isMongoConfigured()) {
    return <div className="studio-empty">Sign in required.</div>;
  }

  await connectMongo();
  const rows = await GenerationModel.find({ ownerId: user.id, deletedAt: null })
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();

  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="studio-page-title">Generations</h1>
      <p className="studio-page-sub">Your real generation jobs. Nothing is seeded.</p>
      {rows.length === 0 ? (
        <div className="studio-empty">
          No generations yet.{" "}
          <Link href="/studio/video" className="text-ink underline">
            Create video
          </Link>
        </div>
      ) : (
        <ul className="mt-6 space-y-2">
          {rows.map((row) => (
            <li
              key={String(row._id)}
              className="rounded-[14px] border border-[var(--line)] bg-[var(--s2)] px-4 py-3 text-[14px]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-ink">{row.type}</span>
                <span className="text-[12px] uppercase tracking-[0.08em] text-faint">
                  {row.status}
                </span>
              </div>
              <p className="mt-1 line-clamp-2 text-[13px] text-muted">
                {typeof row.inputs === "object" &&
                row.inputs &&
                "prompt" in row.inputs &&
                typeof (row.inputs as { prompt?: unknown }).prompt === "string"
                  ? (row.inputs as { prompt: string }).prompt
                  : "No prompt stored"}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
