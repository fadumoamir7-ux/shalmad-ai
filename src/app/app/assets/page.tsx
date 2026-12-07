"use client";

import { useEffect, useState } from "react";

import { EmptyState } from "@/components/app/empty-state";

type Asset = {
  id: string;
  kind: string;
  mimeType: string;
  originalFilename?: string;
};

export default function AssetsPage() {
  const [assets, setAssets] = useState<Asset[]>([]);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      const response = await fetch("/api/assets");
      const data = await response.json();
      if (response.ok && data.ok) setAssets(data.assets ?? []);
      else setMessage(data.error?.message || "Could not load assets.");
    })();
  }, []);

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-[28px] font-medium tracking-[-0.03em]">Assets</h1>
      <p className="mt-2 text-[14px] text-muted">
        Upload product and reference files through R2 once credentials are configured.
      </p>
      {message ? <p className="mt-4 text-[13px] text-[var(--st-fail)]">{message}</p> : null}
      <div className="mt-6">
        {assets.length === 0 ? (
          <EmptyState
            title="Upload your first asset to get started."
            description="Private objects are stored under your user path. No sample media is seeded."
          />
        ) : (
          <ul className="space-y-2">
            {assets.map((asset) => (
              <li
                key={asset.id}
                className="rounded-[14px] border border-[var(--line)] bg-[var(--s2)] px-4 py-3 text-[14px]"
              >
                {asset.originalFilename || asset.id} · {asset.kind} · {asset.mimeType}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
