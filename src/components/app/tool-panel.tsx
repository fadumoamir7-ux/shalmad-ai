"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export function ToolPanel(props: {
  title: string;
  description: string;
  tool: string;
  requiresImage?: boolean;
  requiresMotionVideo?: boolean;
}) {
  const [prompt, setPrompt] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit() {
    setLoading(true);
    setError(null);
    setMessage(null);
    try {
      const response = await fetch("/api/generations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: props.tool,
          prompt: prompt.trim(),
        }),
      });
      const data = (await response.json()) as {
        ok?: boolean;
        error?: { message?: string };
        generation?: { id: string; status: string };
        unavailable?: boolean;
      };

      if (!response.ok || !data.ok) {
        setError(data.error?.message || "We couldn't complete your request.");
        return;
      }

      if (data.unavailable) {
        setMessage(
          "This tool is unavailable until a matching OpenRouter model is enabled in the Model Library.",
        );
        return;
      }

      setMessage(`Generation ${data.generation?.id} created with status ${data.generation?.status}.`);
      setPrompt("");
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-[28px] font-medium tracking-[-0.03em]">{props.title}</h1>
      <p className="mt-2 text-[14px] text-muted">{props.description}</p>

      <div className="mt-8 space-y-4 rounded-[20px] border border-[var(--line)] bg-[var(--s2)] p-5">
        <div>
          <Label htmlFor="prompt">Brief</Label>
          <Textarea
            id="prompt"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Describe the scene in plain words"
            rows={5}
          />
        </div>
        {props.requiresImage ? (
          <p className="text-[13px] text-faint">
            Image upload attaches from Assets after R2 is configured. Submit still validates the
            request.
          </p>
        ) : null}
        {props.requiresMotionVideo ? (
          <p className="rounded-[12px] border border-[var(--st-block)]/20 bg-[var(--st-block-bg)] px-3 py-2 text-[13px] text-[var(--st-block)]">
            Motion Control stays unavailable unless a verified motion-capable model is enabled.
          </p>
        ) : null}
        <Button onClick={submit} disabled={loading || prompt.trim().length < 3}>
          {loading ? "Submitting…" : "Create generation"}
        </Button>
        {error ? <p className="text-[13.5px] text-[var(--st-fail)]">{error}</p> : null}
        {message ? <p className="text-[13.5px] text-[var(--st-done)]">{message}</p> : null}
      </div>
    </div>
  );
}
