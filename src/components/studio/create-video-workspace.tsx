"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, ImageIcon, Type, Users, Upload, X } from "lucide-react";

import { clearCreateDraft, readCreateDraft } from "@/lib/create-draft";

type Mode = "ugc" | "prompt" | "image";

type ModelRow = {
  id: string;
  slug: string;
  displayName: string;
  provider: string;
  modality: string;
  enabled: boolean;
  available: boolean;
  aspectRatios: string[];
  durationsSeconds: number[];
  outputTypes?: string[];
  inputTypes?: string[];
  unavailableReason?: string;
};

type StoryboardShot = {
  startSec?: number;
  endSec?: number;
  action?: string;
  camera?: string;
};

type DirectorPlan = {
  improvedPrompt?: string;
  storyboard?: StoryboardShot[];
  risks?: string[];
  aspectRatioSuggestion?: string;
  notes?: string;
};

type Missing = { step: string; msg: string } | null;

const MODES: { key: Mode; label: string; icon: typeof Users }[] = [
  { key: "ugc", label: "UGC", icon: Users },
  { key: "prompt", label: "Text to Video", icon: Type },
  { key: "image", label: "Image to Video", icon: ImageIcon },
];

const STYLES = [
  { key: "home_ugc", label: "Home UGC", hint: "Phone selfie · natural room light" },
  { key: "outdoor", label: "Outdoor", hint: "Daylight · handheld walk-and-talk" },
  { key: "bathroom", label: "Bathroom mirror", hint: "Close mirror · product demo" },
  { key: "desk", label: "Desk review", hint: "Tabletop unbox · soft lamp" },
];

const DEFAULT_ASPECTS = ["9:16", "1:1", "16:9", "4:5"];
const DEFAULT_DURATIONS = [5, 8, 10];

function toolForMode(mode: Mode) {
  if (mode === "ugc") return "product_ugc";
  if (mode === "image") return "image_to_video";
  return "text_to_video";
}

function estimateCredits(secs: number) {
  return Math.max(10, Math.round(secs * 4));
}

function readFileAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not read the file."));
    reader.readAsDataURL(file);
  });
}

export function CreateVideoWorkspace({ credits = 0 }: { credits?: number }) {
  const [mode, setMode] = useState<Mode>("ugc");
  const [title, setTitle] = useState("Untitled video");
  const [productName, setProductName] = useState("");
  const [productPreview, setProductPreview] = useState<string | null>(null);
  const [characterName, setCharacterName] = useState("");
  const [characterPreview, setCharacterPreview] = useState<string | null>(null);
  const [style, setStyle] = useState("home_ugc");
  const [direction, setDirection] = useState("");
  const [prompt, setPrompt] = useState("");
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageName, setImageName] = useState("");
  const [models, setModels] = useState<ModelRow[]>([]);
  const [modelSlug, setModelSlug] = useState<string | null>(null);
  const [secs, setSecs] = useState(8);
  const [aspect, setAspect] = useState("9:16");
  const [directorOn, setDirectorOn] = useState(true);
  const [plan, setPlan] = useState<DirectorPlan | null>(null);
  const [originalPrompt, setOriginalPrompt] = useState<string | null>(null);
  const [status, setStatus] = useState<string>("");
  const [statusKind, setStatusKind] = useState<"idle" | "err" | "ok">("idle");
  const [busy, setBusy] = useState(false);
  const [generationId, setGenerationId] = useState<string | null>(null);

  useEffect(() => {
    const draft = readCreateDraft();
    if (!draft) return;
    if (draft.mode) setMode(draft.mode);
    if (draft.product?.previewUrl) {
      setProductPreview(draft.product.previewUrl);
      setProductName(draft.product.name || "");
      setMode("ugc");
    }
    if (draft.image?.previewUrl) {
      setImagePreview(draft.image.previewUrl);
      setImageName(draft.image.name || "Image");
      setMode(draft.mode || "image");
    }
    if (draft.idea?.trim()) {
      if (draft.mode === "prompt" || draft.mode === "image") {
        setPrompt(draft.idea.trim());
      } else {
        setDirection(draft.idea.trim());
        setTitle(draft.idea.trim().slice(0, 48) || "Untitled video");
      }
    }
    clearCreateDraft();
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/models");
        const data = (await res.json()) as { ok?: boolean; models?: ModelRow[] };
        if (!cancelled && data.ok && data.models) {
          const video = data.models.filter(
            (m) =>
              m.enabled &&
              m.available &&
              (m.modality === "video" || m.outputTypes?.includes("video")),
          );
          setModels(video);
          if (video[0] && !modelSlug) {
            setModelSlug(video[0].slug);
            if (video[0].durationsSeconds?.[0]) setSecs(video[0].durationsSeconds[0]);
            if (video[0].aspectRatios?.[0]) setAspect(video[0].aspectRatios[0]);
          }
        }
      } catch {
        /* catalog empty until synced */
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const curModel = useMemo(
    () => models.find((m) => m.slug === modelSlug) || null,
    [models, modelSlug],
  );

  const durations = curModel?.durationsSeconds?.length
    ? curModel.durationsSeconds
    : DEFAULT_DURATIONS;
  const aspects = curModel?.aspectRatios?.length ? curModel.aspectRatios : DEFAULT_ASPECTS;
  const cost = estimateCredits(secs);

  const missing: Missing = (() => {
    if (mode === "ugc") {
      if (!productPreview && !productName.trim()) {
        return { step: "product", msg: "Upload or name your product first." };
      }
      if (!characterName.trim()) {
        return { step: "character", msg: "Choose a character for your video." };
      }
      if (!STYLES.some((s) => s.key === style)) {
        return { step: "style", msg: "Choose a video style." };
      }
    }
    if (mode === "image" && !imagePreview) {
      return { step: "image", msg: "Add the image to animate." };
    }
    if (mode !== "ugc" && prompt.trim().length < 3) {
      return {
        step: "prompt",
        msg:
          mode === "image"
            ? "Describe what should happen in the video."
            : "Describe the video you want.",
      };
    }
    if (!curModel) {
      return {
        step: "model",
        msg: models.length
          ? "Choose a video model."
          : "No video model is available yet. Ask an admin to sync OpenRouter models.",
      };
    }
    if (!durations.includes(secs)) {
      return { step: "format", msg: "Choose a length this model makes." };
    }
    if (!aspects.includes(aspect)) {
      return { step: "format", msg: "Choose a format this model makes." };
    }
    return null;
  })();

  const shortCredits = cost > credits;

  function statusLine() {
    if (busy) return "Sending your request…";
    if (generationId) return "Your video job is queued. It keeps going if you leave this page.";
    if (missing) return missing.msg;
    if (shortCredits) {
      return `You have ${credits.toLocaleString()} credits · ${Math.max(0, cost - credits).toLocaleString()} more needed`;
    }
    return `${Math.max(0, credits - cost).toLocaleString()} credits left after this`;
  }

  function buildUgcPrompt() {
    const styleLabel = STYLES.find((s) => s.key === style)?.label || style;
    const bits = [
      `UGC ad for ${productName.trim() || "the product"}.`,
      productPreview ? "A product reference photo is attached — keep the label readable and product accurate." : "",
      `Character: ${characterName.trim()}.`,
      characterPreview ? "A character reference photo is attached — keep the same face and look." : "",
      `Style: ${styleLabel}.`,
      direction.trim() || "Natural handheld phone framing, readable product label, soft light.",
      "Keep faces realistic; no text overlays.",
    ];
    return bits.filter(Boolean).join(" ");
  }

  async function improveWithDirector() {
    const idea =
      mode === "ugc"
        ? [buildUgcPrompt(), direction].filter(Boolean).join("\n")
        : prompt.trim();
    if (idea.length < 3) {
      setStatusKind("err");
      setStatus(mode === "ugc" ? "Add product and character first." : "Write a short brief first.");
      return;
    }
    setBusy(true);
    setStatusKind("idle");
    setStatus("SHALMAD Director is improving the prompt…");
    try {
      const res = await fetch("/api/director/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idea }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        unavailable?: boolean;
        message?: string;
        plan?: DirectorPlan;
        error?: { message?: string };
      };
      if (!res.ok || !data.ok) {
        setStatusKind("err");
        setStatus(data.error?.message || "Director couldn’t plan this brief.");
        return;
      }
      if (data.unavailable) {
        setStatusKind("err");
        setStatus(data.message || "Director isn’t available right now.");
        return;
      }
      const nextPlan = data.plan || {};
      setPlan(nextPlan);
      if (mode !== "ugc" && nextPlan.improvedPrompt) {
        setOriginalPrompt(prompt);
        setPrompt(nextPlan.improvedPrompt);
      }
      if (nextPlan.aspectRatioSuggestion && aspects.includes(nextPlan.aspectRatioSuggestion)) {
        setAspect(nextPlan.aspectRatioSuggestion);
      }
      setStatusKind("ok");
      setStatus("Director’s plan is ready in the preview.");
    } catch {
      setStatusKind("err");
      setStatus("Can’t reach Director. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function generate() {
    if (missing) {
      setStatusKind("err");
      setStatus(missing.msg);
      return;
    }
    if (shortCredits) {
      setStatusKind("err");
      setStatus(`Need ${cost} credits · you have ${credits}. Ask an admin to grant credits.`);
      return;
    }

    setBusy(true);
    setStatusKind("idle");
    setStatus("Sending your request…");
    setGenerationId(null);

    try {
      let finalPrompt =
        mode === "ugc" ? buildUgcPrompt() : prompt.trim();

      if (directorOn && !plan?.improvedPrompt) {
        const res = await fetch("/api/director/plan", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ idea: finalPrompt }),
        });
        const data = (await res.json()) as {
          ok?: boolean;
          unavailable?: boolean;
          plan?: DirectorPlan;
        };
        if (data.ok && !data.unavailable && data.plan?.improvedPrompt) {
          setPlan(data.plan);
          finalPrompt = data.plan.improvedPrompt;
        }
      } else if (directorOn && plan?.improvedPrompt) {
        finalPrompt = plan.improvedPrompt;
      }

      const res = await fetch("/api/generations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: toolForMode(mode),
          prompt: finalPrompt,
          modelSlug: curModel?.slug,
          aspectRatio: aspect,
          durationSeconds: secs,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        unavailable?: boolean;
        message?: string;
        generation?: { id: string; status: string; safeErrorMessage?: string };
        error?: { message?: string };
      };

      if (!res.ok || !data.ok) {
        setStatusKind("err");
        setStatus(data.error?.message || "We couldn’t start this generation.");
        return;
      }
      if (data.unavailable) {
        setStatusKind("err");
        setStatus(data.message || "No enabled video model supports this tool yet.");
        return;
      }

      setGenerationId(data.generation?.id || null);
      setStatusKind("ok");
      setStatus(
        data.generation?.safeErrorMessage ||
          `Generation ${data.generation?.id} · ${data.generation?.status}`,
      );
    } catch {
      setStatusKind("err");
      setStatus("Can’t reach the generation API. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function onProductFile(file: File | null) {
    if (!file) return;
    const url = await readFileAsDataUrl(file);
    setProductPreview(url);
    if (!productName.trim()) setProductName(file.name.replace(/\.[^.]+$/, ""));
  }

  async function onImageFile(file: File | null) {
    if (!file) return;
    const url = await readFileAsDataUrl(file);
    setImagePreview(url);
    setImageName(file.name);
  }

  let step = 1;

  return (
    <div className="cv-layout">
      <section className="st-left" aria-label="Create video">
        <div className="st-head">
          <h1 className="st-title">Create video</h1>
        </div>
        <div className="st-scroll">
          <div className="cv-modes" role="tablist" aria-label="How to create">
            {MODES.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.key}
                  type="button"
                  role="tab"
                  aria-selected={mode === item.key}
                  className={mode === item.key ? "is-active" : undefined}
                  onClick={() => {
                    setMode(item.key);
                    setPlan(null);
                    setGenerationId(null);
                    setStatus("");
                    setStatusKind("idle");
                  }}
                >
                  <Icon className="size-3.5" />
                  {item.label}
                </button>
              );
            })}
          </div>

          {mode === "ugc" ? (
            <>
              <div className={`st-group${productPreview || productName ? " is-done" : ""}`}>
                <div className="st-group-h">
                  <span className="n">{step++}</span>
                  Product
                </div>
                {productPreview ? (
                  <div className="pf-card">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={productPreview} alt="" />
                    <div className="pf-card-t">
                      <b>{productName || "Product"}</b>
                      <span>Local preview · saved to Assets when R2 is configured</span>
                    </div>
                    <button
                      type="button"
                      className="icon-btn"
                      aria-label="Remove product"
                      onClick={() => {
                        setProductPreview(null);
                        setProductName("");
                      }}
                    >
                      <X className="size-4" />
                    </button>
                  </div>
                ) : (
                  <label className="pf-drop">
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      aria-label="Upload your product photo"
                      onChange={(e) => void onProductFile(e.target.files?.[0] || null)}
                    />
                    <Upload className="size-5" />
                    <span>
                      <b>Upload your product photo</b>
                      <span>PNG, JPG or WebP</span>
                    </span>
                  </label>
                )}
                <input
                  className="input input-sm"
                  placeholder="Product name"
                  value={productName}
                  onChange={(e) => setProductName(e.target.value)}
                  aria-label="Product name"
                />
              </div>

              <div className={`st-group${characterName.trim() || characterPreview ? " is-done" : ""}`}>
                <div className="st-group-h">
                  <span className="n">{step++}</span>
                  Character
                </div>
                {characterPreview ? (
                  <div className="pf-card">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={characterPreview} alt="" />
                    <div className="pf-card-t">
                      <b>{characterName || "Character"}</b>
                      <span>Reference photo</span>
                    </div>
                    <button
                      type="button"
                      className="icon-btn"
                      aria-label="Remove character photo"
                      onClick={() => setCharacterPreview(null)}
                    >
                      <X className="size-4" />
                    </button>
                  </div>
                ) : (
                  <label className="pf-drop">
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      aria-label="Upload a character photo"
                      onChange={(e) => {
                        const file = e.target.files?.[0] || null;
                        if (!file) return;
                        void readFileAsDataUrl(file).then((url) => {
                          setCharacterPreview(url);
                          if (!characterName.trim()) {
                            setCharacterName(file.name.replace(/\.[^.]+$/, ""));
                          }
                        });
                      }}
                    />
                    <Upload className="size-5" />
                    <span>
                      <b>Upload a character photo</b>
                      <span>PNG, JPG or WebP · face clearly visible</span>
                    </span>
                  </label>
                )}
                <input
                  className="input"
                  placeholder="e.g. Amina · 20s · warm smile"
                  value={characterName}
                  onChange={(e) => setCharacterName(e.target.value)}
                  aria-label="Character"
                />
                <p className="field-hint">
                  Saved characters live under{" "}
                  <Link href="/studio/characters" className="link">
                    Characters
                  </Link>
                  . Face ID models need a verified character later.
                </p>
              </div>

              <div className="st-group is-done">
                <div className="st-group-h">
                  <span className="n">{step++}</span>
                  Style
                </div>
                <div className="style-grid" role="radiogroup" aria-label="Video style">
                  {STYLES.map((s) => (
                    <button
                      key={s.key}
                      type="button"
                      role="radio"
                      aria-checked={style === s.key}
                      className={`style-tile${style === s.key ? " is-on" : ""}`}
                      onClick={() => setStyle(s.key)}
                    >
                      <b>{s.label}</b>
                      <span className="h">{s.hint}</span>
                    </button>
                  ))}
                </div>
                <label className="field" htmlFor="vDir">
                  <span className="set-label">
                    What should happen? <span className="faint">· optional</span>
                  </span>
                  <textarea
                    id="vDir"
                    className="cv-textarea"
                    maxLength={600}
                    placeholder='For example: she says “this is my everyday cream” and rubs a little on her hands.'
                    value={direction}
                    onChange={(e) => setDirection(e.target.value)}
                  />
                </label>
                <div className="cv-auto">
                  <span>
                    <b>SHALMAD Director plans it first</b>
                    <span className="hint">
                      {directorOn
                        ? "Free. Improves action, camera and light before credits are spent."
                        : "Off: your exact words go to the model."}
                    </span>
                  </span>
                  <button
                    type="button"
                    className="switch"
                    role="switch"
                    aria-checked={directorOn}
                    aria-label="SHALMAD Director plans the video first"
                    onClick={() => setDirectorOn((v) => !v)}
                  >
                    <i />
                  </button>
                </div>
              </div>
            </>
          ) : null}

          {mode === "image" ? (
            <div className={`st-group${imagePreview ? " is-done" : ""}`}>
              <div className="st-group-h">
                <span className="n">{step++}</span>
                Image
              </div>
              {imagePreview ? (
                <div className="pf-card">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={imagePreview} alt="" />
                  <div className="pf-card-t">
                    <b>{imageName || "Image"}</b>
                    <span>Becomes the first frame</span>
                  </div>
                  <button
                    type="button"
                    className="icon-btn"
                    aria-label="Remove image"
                    onClick={() => {
                      setImagePreview(null);
                      setImageName("");
                    }}
                  >
                    <X className="size-4" />
                  </button>
                </div>
              ) : (
                <label className="pf-drop">
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    aria-label="Upload the image to animate"
                    onChange={(e) => void onImageFile(e.target.files?.[0] || null)}
                  />
                  <ImageIcon className="size-5" />
                  <span>
                    <b>Upload the image to animate</b>
                    <span>It becomes the first frame of the video</span>
                  </span>
                </label>
              )}
            </div>
          ) : null}

          {mode !== "ugc" ? (
            <div className={`st-group${prompt.trim().length > 2 ? " is-done" : ""}`}>
              <div className="st-group-h">
                <span className="n">{step++}</span>
                {mode === "image" ? "What should happen?" : "Prompt"}
              </div>
              <div className="prompt-box">
                <textarea
                  className="cv-textarea"
                  maxLength={1500}
                  placeholder={
                    mode === "image"
                      ? "She picks up the jar, turns it so the label shows and smiles at the camera."
                      : "A young woman at home holds a skincare jar up to her phone camera and tells a friend why she loves it."
                  }
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  aria-label={mode === "image" ? "What should happen?" : "Prompt"}
                />
                <div className="prompt-tools">
                  <button type="button" className="improve-btn" onClick={() => void improveWithDirector()} disabled={busy}>
                    Director
                  </button>
                  <span className="prompt-count">{prompt.length} / 1,500</span>
                </div>
              </div>
              {originalPrompt ? (
                <button
                  type="button"
                  className="link xs"
                  onClick={() => {
                    setPrompt(originalPrompt);
                    setOriginalPrompt(null);
                  }}
                >
                  Undo Director prompt
                </button>
              ) : null}
              <div className="cv-auto">
                <span>
                  <b>SHALMAD Director plans it first</b>
                  <span className="hint">
                    {directorOn
                      ? "Free. Turns your brief into a model-ready prompt."
                      : "Off: your exact words go to the model."}
                  </span>
                </span>
                <button
                  type="button"
                  className="switch"
                  role="switch"
                  aria-checked={directorOn}
                  aria-label="SHALMAD Director plans the video first"
                  onClick={() => setDirectorOn((v) => !v)}
                >
                  <i />
                </button>
              </div>
            </div>
          ) : null}

          <div className={`st-group${curModel ? " is-done" : ""}`}>
            <div className="st-group-h">
              <span className="n">{step++}</span>
              Model
              {curModel ? <span className="pf-val">{curModel.displayName}</span> : null}
            </div>
            {models.length ? (
              <div className="vm-list" role="radiogroup" aria-label="Video model">
                {models.map((m) => (
                  <button
                    key={m.slug}
                    type="button"
                    role="radio"
                    aria-checked={modelSlug === m.slug}
                    className={`vm-row${modelSlug === m.slug ? " is-on" : ""}`}
                    onClick={() => {
                      setModelSlug(m.slug);
                      if (m.durationsSeconds?.[0]) setSecs(m.durationsSeconds[0]);
                      if (m.aspectRatios?.[0]) setAspect(m.aspectRatios[0]);
                    }}
                  >
                    <span className="vm-t">
                      <b>{m.displayName}</b>
                      <span className="vm-cap">
                        {[m.provider, m.unavailableReason].filter(Boolean).join(" · ") ||
                          "Video model"}
                      </span>
                    </span>
                    <span className="vm-price">{estimateCredits(secs)} cr</span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="pf-muted">No video model is available yet.</div>
            )}
          </div>

          <div className={`st-group${curModel ? " is-done" : ""}`}>
            <div className="st-group-h">
              <span className="n">{step++}</span>
              Duration & format
              {curModel ? (
                <span className="pf-val">
                  {secs} sec · {aspect}
                </span>
              ) : null}
            </div>
            {curModel ? (
              <>
                <div className="cv-set">
                  <div className="set-label">Duration</div>
                  <div className="chip-row" role="radiogroup" aria-label="Duration">
                    {durations.map((d) => (
                      <button
                        key={d}
                        type="button"
                        className={`chip${secs === d ? " is-active" : ""}`}
                        role="radio"
                        aria-checked={secs === d}
                        onClick={() => setSecs(d)}
                      >
                        {d} sec
                      </button>
                    ))}
                  </div>
                </div>
                <div className="cv-set">
                  <div className="set-label">Format</div>
                  <div className="chip-row" role="radiogroup" aria-label="Aspect ratio">
                    {aspects.map((a) => (
                      <button
                        key={a}
                        type="button"
                        className={`chip${aspect === a ? " is-active" : ""}`}
                        role="radio"
                        aria-checked={aspect === a}
                        onClick={() => setAspect(a)}
                      >
                        {a}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              <div className="pf-muted">Choose a model first.</div>
            )}
          </div>
        </div>

        <div className="st-foot">
          <button
            type="button"
            className="gen-btn"
            disabled={busy || Boolean(missing) || shortCredits}
            onClick={() => void generate()}
          >
            <span className="row" style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
              <ArrowRight className="size-4" />
              {busy ? "Generating…" : "Generate video"}
            </span>
            <span className="cr">{cost} cr</span>
          </button>
          <p
            className={`cv-status${statusKind === "err" ? " is-err" : statusKind === "ok" ? " is-ok" : ""}`}
          >
            {status || statusLine()}
          </p>
        </div>
      </section>

      <section className="st-center" aria-label="Preview">
        <div className="st-bar">
          <input
            className="title-input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            aria-label="Video title"
          />
          <span className="saved">{generationId ? "Job started" : "Draft"}</span>
        </div>
        <div className="st-stage">
          <div
            className={`frame${plan?.storyboard?.length || plan?.improvedPrompt ? " has-plan" : ""}`}
            style={{ aspectRatio: aspect.replace(":", " / ") }}
          >
            {plan?.storyboard?.length ? (
              <>
                <h3>Director storyboard</h3>
                <ol>
                  {plan.storyboard.slice(0, 8).map((shot, i) => (
                    <li key={i}>
                      {shot.startSec != null && shot.endSec != null
                        ? `${shot.startSec}–${shot.endSec}s · `
                        : ""}
                      {shot.action || shot.camera || "Shot"}
                    </li>
                  ))}
                </ol>
              </>
            ) : plan?.improvedPrompt ? (
              <>
                <h3>Director prompt</h3>
                <p style={{ margin: 0, fontSize: 12.5, color: "var(--ink-2)" }}>
                  {plan.improvedPrompt}
                </p>
              </>
            ) : (
              <p style={{ margin: 0 }}>
                {mode === "ugc"
                  ? "Add product + character. Preview shows Director shots before you spend credits."
                  : mode === "image"
                    ? "Upload a still, describe the motion, then Generate."
                    : "Write a brief. Director can improve it before generation."}
              </p>
            )}
          </div>
        </div>
        <div className="st-under">
          {mode === "ugc"
            ? "UGC path: Product → Character → Style → Model → Duration & format → Generate."
            : mode === "prompt"
              ? "Text to Video: Prompt → Model → Duration & format → Generate."
              : "Image to Video: Image → Motion prompt → Model → Duration & format → Generate."}
        </div>
      </section>
    </div>
  );
}
