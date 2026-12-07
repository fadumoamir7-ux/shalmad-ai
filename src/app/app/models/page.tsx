"use client";

import { useEffect, useState } from "react";

import { EmptyState } from "@/components/app/empty-state";

type Model = {
  id: string;
  slug: string;
  displayName: string;
  provider: string;
  modality: string;
  enabled: boolean;
  available: boolean;
  supportsMotionControl?: boolean;
};

export default function ModelsLibraryPage() {
  const [models, setModels] = useState<Model[]>([]);
  const [configured, setConfigured] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      const response = await fetch("/api/models");
      const data = await response.json();
      if (!response.ok || !data.ok) {
        setError(data.error?.message || "Could not load models.");
        return;
      }
      setConfigured(Boolean(data.openrouterConfigured));
      setModels(data.models ?? []);
    })();
  }, []);

  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="text-[28px] font-medium tracking-[-0.03em]">Model Library</h1>
      <p className="mt-2 text-[14px] text-muted">
        Capabilities come from OpenRouter sync. Models stay disabled until an admin enables them.
        OpenRouter configured: {configured ? "yes" : "no"}.
      </p>
      {error ? <p className="mt-4 text-[13px] text-[var(--st-fail)]">{error}</p> : null}
      <div className="mt-6">
        {models.length === 0 ? (
          <EmptyState
            title="No AI models are currently available."
            description="Configure OPENROUTER_API_KEY, then have an admin sync models from /api/models/sync."
          />
        ) : (
          <ul className="space-y-2">
            {models.map((model) => (
              <li
                key={model.id}
                className="rounded-[14px] border border-[var(--line)] bg-[var(--s2)] px-4 py-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-medium">{model.displayName}</p>
                    <p className="text-[12px] text-faint">
                      {model.provider} · {model.modality} · {model.slug}
                    </p>
                  </div>
                  <p className="text-[12px] text-muted">
                    {model.enabled ? "Enabled" : "Disabled"} ·{" "}
                    {model.available ? "Available" : "Unavailable"}
                    {model.supportsMotionControl ? " · Motion" : ""}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
