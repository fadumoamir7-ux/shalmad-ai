"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type Plan = {
  improvedPrompt?: string;
  storyboard?: Array<{ startSec?: number; endSec?: number; action?: string; camera?: string }>;
  risks?: string[];
  aspectRatioSuggestion?: string;
  notes?: string;
};

export default function DirectorPage() {
  const [idea, setIdea] = useState("");
  const [plan, setPlan] = useState<Plan | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function runDirector() {
    setLoading(true);
    setError(null);
    setInfo(null);
    setPlan(null);
    try {
      const response = await fetch("/api/director/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idea }),
      });
      const data = (await response.json()) as {
        ok?: boolean;
        unavailable?: boolean;
        message?: string;
        plan?: Plan;
        error?: { message?: string };
      };

      if (!response.ok || !data.ok) {
        setError(data.error?.message || "Director could not complete this request.");
        return;
      }
      if (data.unavailable) {
        setInfo(data.message || "Director is unavailable until OpenRouter is configured.");
        return;
      }
      setPlan(data.plan ?? null);
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-[28px] font-medium tracking-[-0.03em]">AI Director</h1>
      <p className="mt-2 text-[14px] text-muted">
        Describe the ad in plain words. Director returns a storyboard and improved prompt — not a
        generic chatbot reply.
      </p>

      <div className="mt-8 rounded-[20px] border border-[var(--line)] bg-[var(--s2)] p-5">
        <Label htmlFor="idea">Your idea</Label>
        <Textarea
          id="idea"
          rows={5}
          value={idea}
          onChange={(e) => setIdea(e.target.value)}
          placeholder="Woman in her car shows the cream jar label to camera, then applies it"
        />
        <Button className="mt-4" onClick={runDirector} disabled={loading || idea.trim().length < 3}>
          {loading ? "Planning…" : "Direct"}
        </Button>
        {error ? <p className="mt-3 text-[13.5px] text-[var(--st-fail)]">{error}</p> : null}
        {info ? <p className="mt-3 text-[13.5px] text-[var(--st-block)]">{info}</p> : null}
      </div>

      {plan ? (
        <div className="mt-6 space-y-4">
          {plan.improvedPrompt ? (
            <section className="rounded-[16px] border border-[var(--line)] bg-[var(--s2)] p-4">
              <h2 className="text-[13px] uppercase tracking-[0.08em] text-faint">Improved prompt</h2>
              <p className="mt-2 whitespace-pre-wrap text-[14px] text-ink-2">{plan.improvedPrompt}</p>
            </section>
          ) : null}
          {plan.storyboard?.length ? (
            <section className="rounded-[16px] border border-[var(--line)] bg-[var(--s2)] p-4">
              <h2 className="text-[13px] uppercase tracking-[0.08em] text-faint">Storyboard</h2>
              <ol className="mt-3 space-y-2">
                {plan.storyboard.map((beat, index) => (
                  <li key={index} className="rounded-[12px] bg-[var(--s3)] px-3 py-2 text-[14px]">
                    <span className="text-faint">
                      {beat.startSec ?? "?"}-{beat.endSec ?? "?"}s
                    </span>{" "}
                    {beat.action} · {beat.camera}
                  </li>
                ))}
              </ol>
            </section>
          ) : null}
          {plan.risks?.length ? (
            <section className="rounded-[16px] border border-[var(--line)] bg-[var(--s2)] p-4">
              <h2 className="text-[13px] uppercase tracking-[0.08em] text-faint">Risks</h2>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-[14px] text-ink-2">
                {plan.risks.map((risk) => (
                  <li key={risk}>{risk}</li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
