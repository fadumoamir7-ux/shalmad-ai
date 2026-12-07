"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

/** Customer tool workspace — labels/flow mirrored from Hufan studio create pages. */
export function StudioToolPage(props: {
  title: string;
  description: string;
  tool: string;
  placeholder: string;
  requiresImage?: boolean;
  requiresMotionVideo?: boolean;
  unavailableNote?: string;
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
          props.unavailableNote ||
            "This tool is unavailable until a matching OpenRouter model is enabled.",
        );
        return;
      }
      setMessage(`Generation ${data.generation?.id} · ${data.generation?.status}`);
      setPrompt("");
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="studio-page-title">{props.title}</h1>
      <p className="studio-page-sub">{props.description}</p>

      <div className="studio-panel space-y-4">
        <div>
          <Label htmlFor="brief">Your idea</Label>
          <Textarea
            id="brief"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder={props.placeholder}
            rows={5}
          />
        </div>
        {props.requiresImage ? (
          <p className="text-[13px] text-faint">
            Add a product/reference photo from Assets after R2 is configured.
          </p>
        ) : null}
        {props.requiresMotionVideo ? (
          <p className="rounded-[12px] border border-[var(--st-block)]/20 bg-[var(--st-block-bg)] px-3 py-2 text-[13px] text-[var(--st-block)]">
            Needs a character photo + reference motion video. Stays unavailable without a verified
            motion model.
          </p>
        ) : null}
        <Button onClick={submit} disabled={loading || prompt.trim().length < 3}>
          {loading ? "Working…" : "Generate"}
        </Button>
        {error ? <p className="text-[13.5px] text-[var(--st-fail)]">{error}</p> : null}
        {message ? <p className="text-[13.5px] text-[var(--st-done)]">{message}</p> : null}
      </div>
    </div>
  );
}
