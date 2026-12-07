"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";

export function SyncModelsButton() {
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function sync() {
    setLoading(true);
    setMessage(null);
    try {
      const response = await fetch("/api/models/sync", { method: "POST" });
      const data = await response.json();
      if (!response.ok || !data.ok) {
        setMessage(data.error?.message || "Sync failed.");
        return;
      }
      setMessage(
        data.reason === "openrouter_unconfigured"
          ? "OpenRouter is not configured."
          : `Synced ${data.synced} models.`,
      );
    } catch {
      setMessage("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-2">
      <Button onClick={sync} disabled={loading}>
        {loading ? "Syncing…" : "Sync OpenRouter models"}
      </Button>
      {message ? <p className="text-[13.5px] text-muted">{message}</p> : null}
    </div>
  );
}
