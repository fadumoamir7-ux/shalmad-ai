"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  Clapperboard,
  ImageIcon,
  Plus,
  Sparkles,
  Type,
  Upload,
  Wand2,
  X,
} from "lucide-react";

import {
  estimateImageCredits,
  friendlyImageModelHint,
  friendlyImageModelName,
} from "@/lib/image-credit-cost";
import { saveCreateDraft } from "@/lib/create-draft";

type Mode = "product" | "text" | "image";

type ModelRow = {
  id: string;
  slug: string;
  displayName: string;
  provider: string;
  modality: string;
  enabled: boolean;
  available: boolean;
  aspectRatios: string[];
  resolutions?: string[];
  outputTypes?: string[];
  inputTypes?: string[];
  unavailableReason?: string;
};

type DirectorPlan = {
  improvedPrompt?: string;
  risks?: string[];
  aspectRatioSuggestion?: string;
  notes?: string;
};

type AssetRow = {
  id: string;
  kind: string;
  originalFilename?: string;
  publicUrl?: string | null;
};

type Missing = { step: string; msg: string } | null;

const ACCEPT = "image/png,image/jpeg,image/webp";
const DEFAULT_ASPECTS = ["1:1", "4:5", "9:16", "16:9"];
const DEFAULT_RESOLUTIONS = ["1K", "2K", "4K"];

const MODES: { key: Mode; label: string; short: string; icon: typeof Type }[] = [
  { key: "product", label: "Product", short: "Product", icon: Sparkles },
  { key: "text", label: "Text to Image", short: "Text", icon: Type },
  { key: "image", label: "Image to Image", short: "Edit", icon: ImageIcon },
];

const WHAT_OPTIONS = ["Holding it", "Using it", "Presenting it", "Product only"] as const;
const WHERE_OPTIONS = [
  "Bathroom",
  "Kitchen",
  "Living room",
  "Bedroom",
  "Outdoor café",
  "Studio",
  "By a window",
  "Bright desk",
  "Sleek store",
] as const;
const STYLE_OPTIONS = ["Natural", "Lifestyle", "Studio"] as const;

function readFileAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not read the file."));
    reader.readAsDataURL(file);
  });
}

function isPreferredImageModel(slug: string) {
  const s = slug.toLowerCase();
  return s.includes("gpt-image") || s.includes("gemini-3-pro-image") || s.includes("nano-banana");
}

export function CreateImageWorkspace({ credits = 0 }: { credits?: number }) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const addRef = useRef<HTMLButtonElement>(null);
  const pickRef = useRef<HTMLDivElement>(null);

  const [mode, setMode] = useState<Mode>("product");
  const [title, setTitle] = useState("Untitled image");
  const [prompt, setPrompt] = useState("");
  const [what, setWhat] = useState<(typeof WHAT_OPTIONS)[number]>("Holding it");
  const [where, setWhere] = useState<(typeof WHERE_OPTIONS)[number]>("By a window");
  const [style, setStyle] = useState<(typeof STYLE_OPTIONS)[number]>("Natural");
  const [refPreview, setRefPreview] = useState<string | null>(null);
  const [refName, setRefName] = useState("");
  const [refUrl, setRefUrl] = useState<string | null>(null);
  const [models, setModels] = useState<ModelRow[]>([]);
  const [modelSlug, setModelSlug] = useState<string | null>(null);
  const [aspect, setAspect] = useState("1:1");
  const [resolution, setResolution] = useState("2K");
  const [quality, setQuality] = useState<"auto" | "low" | "medium" | "high">("auto");
  const [directorOn, setDirectorOn] = useState(true);
  const [plan, setPlan] = useState<DirectorPlan | null>(null);
  const [originalPrompt, setOriginalPrompt] = useState<string | null>(null);
  const [status, setStatus] = useState("");
  const [statusKind, setStatusKind] = useState<"idle" | "err" | "ok">("idle");
  const [busy, setBusy] = useState(false);
  const [generationId, setGenerationId] = useState<string | null>(null);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [pickOpen, setPickOpen] = useState(false);
  const [assetsOpen, setAssetsOpen] = useState(false);
  const [assets, setAssets] = useState<AssetRow[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [creditBalance, setCreditBalance] = useState(credits);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/models", { cache: "no-store" });
        const data = (await res.json()) as { ok?: boolean; models?: ModelRow[] };
        if (cancelled || !data.ok || !data.models) return;

        const preferred = data.models
          .filter(
            (m) =>
              m.enabled &&
              m.available !== false &&
              (m.modality === "image" || m.outputTypes?.includes("image")) &&
              isPreferredImageModel(m.slug),
          )
          .sort((a, b) => {
            const rank = (slug: string) => {
              const s = slug.toLowerCase();
              if (s === "openai/gpt-image-2") return 0;
              if (s === "google/gemini-3-pro-image") return 1;
              if (s.includes("gpt-image-2")) return 2;
              if (s.includes("gemini-3-pro-image")) return 3;
              return 4;
            };
            return rank(a.slug) - rank(b.slug) || a.displayName.localeCompare(b.displayName);
          });

        // Keep the studio focused on the two platform families (dedupe by friendly name).
        const seen = new Set<string>();
        const list = preferred.filter((m) => {
          const key = friendlyImageModelName(m.slug, m.displayName);
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        });

        setModels(list);
        if (list[0]) {
          setModelSlug(list[0].slug);
          if (list[0].aspectRatios?.[0]) setAspect(list[0].aspectRatios[0]);
          if (list[0].resolutions?.[0]) setResolution(list[0].resolutions[0]);
        }
      } catch {
        /* catalog empty until synced */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!pickOpen) return;
    function onDoc(event: MouseEvent) {
      const target = event.target as Node;
      if (pickRef.current?.contains(target) || addRef.current?.contains(target)) return;
      setPickOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setPickOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [pickOpen]);

  const curModel = useMemo(
    () => models.find((m) => m.slug === modelSlug) || null,
    [models, modelSlug],
  );

  const aspects = curModel?.aspectRatios?.length
    ? curModel.aspectRatios.filter((a) => DEFAULT_ASPECTS.includes(a) || a.includes(":"))
    : DEFAULT_ASPECTS;
  const resolutions = curModel?.resolutions?.length
    ? curModel.resolutions
    : DEFAULT_RESOLUTIONS;
  const supportsResolution =
    Boolean(curModel?.slug.toLowerCase().includes("gemini-3-pro-image")) ||
    Boolean(curModel?.resolutions?.length);
  const supportsQuality = Boolean(curModel?.slug.toLowerCase().includes("gpt-image"));
  const cost = estimateImageCredits(curModel?.slug);
  const shortCredits = cost > creditBalance;

  const productPrompt = useMemo(() => {
    const bits = [
      `Product photo: ${what.toLowerCase()}.`,
      `Setting: ${where.toLowerCase()}.`,
      `Style: ${style.toLowerCase()} lighting and framing.`,
      refPreview
        ? "Use the attached product photo as the reference — keep label text readable, true proportions, and product identity."
        : "Photoreal product photography for ads and social.",
      "No text overlays, watermarks, or invented logos.",
    ];
    return bits.join(" ");
  }, [what, where, style, refPreview]);

  const workingPrompt = mode === "product" ? productPrompt : prompt;

  const missing: Missing = (() => {
    if (mode === "image" && !refPreview && !refUrl) {
      return { step: "image", msg: "Upload a reference image to edit." };
    }
    if (mode !== "product" && prompt.trim().length < 3) {
      return {
        step: "prompt",
        msg:
          mode === "image"
            ? "Describe how the image should change."
            : "Describe the image you want.",
      };
    }
    if (!curModel) {
      return {
        step: "model",
        msg: models.length
          ? "Choose an image model."
          : "No image model is available yet. Ask an admin to sync and enable OpenRouter image models.",
      };
    }
    if (!aspects.includes(aspect)) {
      return { step: "format", msg: "Choose a format this model supports." };
    }
    return null;
  })();

  function statusLine() {
    if (busy) return "Generating your image…";
    if (resultUrl) return "Image ready — download or continue to video.";
    if (missing) return missing.msg;
    if (shortCredits) {
      return `You have ${creditBalance.toLocaleString()} credits · ${Math.max(0, cost - creditBalance).toLocaleString()} more needed`;
    }
    return `${Math.max(0, creditBalance - cost).toLocaleString()} credits left after this`;
  }

  async function uploadReference(file: File) {
    const preview = await readFileAsDataUrl(file);
    setRefPreview(preview);
    setRefName(file.name.replace(/\.[^.]+$/, "") || "Reference");
    setRefUrl(preview);
    setPickOpen(false);
    setMode((m) => (m === "text" ? "image" : m));

    try {
      const res = await fetch("/api/assets/upload-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "image",
          mimeType: file.type || "image/jpeg",
          sizeBytes: file.size,
          filename: file.name,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        unavailable?: boolean;
        upload?: { url: string; publicUrl?: string | null };
      };
      if (!res.ok || !data.ok || data.unavailable || !data.upload?.url) return;
      const put = await fetch(data.upload.url, {
        method: "PUT",
        headers: { "Content-Type": file.type || "image/jpeg" },
        body: file,
      });
      if (put.ok && data.upload.publicUrl) {
        setRefUrl(data.upload.publicUrl);
      }
    } catch {
      /* keep data URL fallback for OpenRouter input_references */
    }
  }

  async function loadAssets() {
    try {
      const res = await fetch("/api/assets");
      const data = (await res.json()) as { ok?: boolean; assets?: AssetRow[] };
      if (data.ok && data.assets) {
        setAssets(data.assets.filter((a) => a.kind === "image" && a.publicUrl));
      }
    } catch {
      setAssets([]);
    }
  }

  async function improveWithDirector() {
    const idea = workingPrompt.trim();
    if (idea.length < 3) {
      setStatusKind("err");
      setStatus(mode === "product" ? "Pick the three choices first." : "Write a short brief first.");
      return;
    }
    setBusy(true);
    setStatusKind("idle");
    setStatus("SHALMAD Director is writing the image prompt…");
    try {
      const res = await fetch("/api/director/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idea,
          mode: "image",
          hasReferenceImage: Boolean(refPreview || refUrl),
        }),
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
        setStatus(data.error?.message || "Director couldn’t improve this brief.");
        return;
      }
      if (data.unavailable) {
        setStatusKind("err");
        setStatus(data.message || "Director isn’t available right now.");
        return;
      }
      const nextPlan = data.plan || {};
      setPlan(nextPlan);
      if (mode !== "product" && nextPlan.improvedPrompt) {
        setOriginalPrompt(prompt);
        setPrompt(nextPlan.improvedPrompt);
      }
      if (nextPlan.aspectRatioSuggestion && aspects.includes(nextPlan.aspectRatioSuggestion)) {
        setAspect(nextPlan.aspectRatioSuggestion);
      }
      setStatusKind("ok");
      setStatus("Director prompt is ready in the preview.");
    } catch {
      setStatusKind("err");
      setStatus("Can’t reach Director. Try again.");
    } finally {
      setBusy(false);
      setPickOpen(false);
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
      setStatus(`Need ${cost} credits · you have ${creditBalance}.`);
      return;
    }

    setBusy(true);
    setStatusKind("idle");
    setStatus("Sending your image request…");
    setGenerationId(null);
    setResultUrl(null);

    try {
      let finalPrompt = workingPrompt.trim();

      if (directorOn && !plan?.improvedPrompt) {
        const res = await fetch("/api/director/plan", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            idea: finalPrompt,
            mode: "image",
            hasReferenceImage: Boolean(refPreview || refUrl),
          }),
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

      const apiMode =
        mode === "image" || (mode === "product" && (refPreview || refUrl))
          ? "image_to_image"
          : mode === "product"
            ? "product"
            : "text_to_image";

      const payload: Record<string, unknown> = {
        type: "image",
        prompt: finalPrompt,
        modelSlug: curModel?.slug,
        aspectRatio: aspect,
        mode: apiMode,
      };
      if (supportsResolution) payload.resolution = resolution;
      if (supportsQuality) payload.quality = quality;
      if (refUrl) payload.referenceImageUrls = [refUrl];

      const res = await fetch("/api/generations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        unavailable?: boolean;
        message?: string;
        generation?: {
          id: string;
          status: string;
          safeErrorMessage?: string;
          previewUrl?: string | null;
          creditsReserved?: number;
        };
        error?: { message?: string; code?: string };
      };

      if (!res.ok || !data.ok) {
        setStatusKind("err");
        setStatus(data.error?.message || "We couldn’t start this image generation.");
        return;
      }
      if (data.unavailable) {
        setStatusKind("err");
        setStatus(data.message || "No enabled image model supports this yet.");
        return;
      }

      setGenerationId(data.generation?.id || null);
      if (data.generation?.creditsReserved) {
        setCreditBalance((c) => Math.max(0, c - (data.generation?.creditsReserved || 0)));
      }

      if (data.generation?.status === "completed" && data.generation.previewUrl) {
        setResultUrl(data.generation.previewUrl);
        setStatusKind("ok");
        setStatus(data.generation.safeErrorMessage || "Image ready.");
      } else if (data.generation?.status === "failed") {
        setStatusKind("err");
        setStatus(data.generation.safeErrorMessage || "Generation failed.");
      } else if (data.generation?.id) {
        await pollUntilDone(data.generation.id);
      }
    } catch {
      setStatusKind("err");
      setStatus("Can’t reach the generation API. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function pollUntilDone(id: string) {
    for (let i = 0; i < 40; i += 1) {
      await new Promise((r) => setTimeout(r, 1500));
      const res = await fetch(`/api/generations/${id}`);
      const data = (await res.json()) as {
        ok?: boolean;
        generation?: {
          status: string;
          safeErrorMessage?: string;
          inputs?: { previewUrl?: string | null };
        };
      };
      if (!data.ok || !data.generation) continue;
      if (data.generation.status === "completed") {
        setResultUrl(data.generation.inputs?.previewUrl || null);
        setStatusKind("ok");
        setStatus("Image ready.");
        return;
      }
      if (data.generation.status === "failed") {
        setStatusKind("err");
        setStatus(data.generation.safeErrorMessage || "Generation failed.");
        return;
      }
      setStatus(`Still generating… (${data.generation.status})`);
    }
    setStatusKind("err");
    setStatus("Still running — check Generations in a moment.");
  }

  function continueToVideo() {
    if (!resultUrl) return;
    saveCreateDraft({
      mode: "image",
      idea: workingPrompt.trim() || undefined,
      image: { name: title || "Generated image", previewUrl: resultUrl },
    });
    router.push("/studio/video");
  }

  let step = 1;

  return (
    <div className="ci-root">
      <div className="ci-layout">
        <section className="ci-left" aria-label="Create image">
          <div className="ci-head">
            <h1 className="ci-title">Create image</h1>
            <span className="ci-credits" suppressHydrationWarning>
              {creditBalance} cr
            </span>
          </div>

          <div className="ci-scroll">
            <div className="ci-modes" role="tablist" aria-label="How to create">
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
                      setResultUrl(null);
                      setStatus("");
                      setStatusKind("idle");
                    }}
                  >
                    <Icon className="size-3.5" />
                    <span className="ci-mode-full">{item.label}</span>
                    <span className="ci-mode-short">{item.short}</span>
                  </button>
                );
              })}
            </div>

            {(mode === "image" || mode === "product") && (
              <div className={`ci-group${refPreview ? " is-done" : ""}`}>
                <div className="ci-group-h">
                  <span className="n">{step++}</span>
                  {mode === "product" ? "Product photo" : "Reference image"}
                  {mode === "product" ? (
                    <span className="ci-opt">optional</span>
                  ) : null}
                </div>
                {refPreview ? (
                  <div className="ci-ref">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={refPreview} alt="" />
                    <div className="ci-ref-t">
                      <b>{refName || "Reference"}</b>
                      <span>
                        {mode === "image"
                          ? "Source for image-to-image"
                          : "Product identity preserved"}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="ci-icon-btn"
                      aria-label="Remove reference"
                      onClick={() => {
                        setRefPreview(null);
                        setRefName("");
                        setRefUrl(null);
                      }}
                    >
                      <X className="size-4" />
                    </button>
                  </div>
                ) : (
                  <label
                    className={`ci-drop${dragOver ? " is-drag" : ""}`}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragOver(true);
                    }}
                    onDragLeave={() => setDragOver(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragOver(false);
                      const file = e.dataTransfer.files?.[0];
                      if (file) void uploadReference(file);
                    }}
                  >
                    <input
                      type="file"
                      accept={ACCEPT}
                      aria-label="Upload reference image"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) void uploadReference(file);
                        e.target.value = "";
                      }}
                    />
                    <Upload className="size-5" />
                    <span>
                      <b>Upload a product or reference photo</b>
                      <span>PNG, JPG or WebP · clear label when possible</span>
                    </span>
                  </label>
                )}
              </div>
            )}

            {mode === "product" ? (
              <div className="ci-group is-done">
                <div className="ci-group-h">
                  <span className="n">{step++}</span>
                  Three choices
                </div>
                <div className="ci-set">
                  <div className="ci-label">What happens</div>
                  <div className="ci-chips" role="radiogroup" aria-label="What happens">
                    {WHAT_OPTIONS.map((option) => (
                      <button
                        key={option}
                        type="button"
                        role="radio"
                        aria-checked={what === option}
                        className={`ci-chip${what === option ? " is-on" : ""}`}
                        onClick={() => {
                          setWhat(option);
                          setPlan(null);
                        }}
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="ci-set">
                  <div className="ci-label">Where</div>
                  <div className="ci-chips" role="radiogroup" aria-label="Where">
                    {WHERE_OPTIONS.map((option) => (
                      <button
                        key={option}
                        type="button"
                        role="radio"
                        aria-checked={where === option}
                        className={`ci-chip${where === option ? " is-on" : ""}`}
                        onClick={() => {
                          setWhere(option);
                          setPlan(null);
                        }}
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="ci-set">
                  <div className="ci-label">Style</div>
                  <div className="ci-chips" role="radiogroup" aria-label="Style">
                    {STYLE_OPTIONS.map((option) => (
                      <button
                        key={option}
                        type="button"
                        role="radio"
                        aria-checked={style === option}
                        className={`ci-chip${style === option ? " is-on" : ""}`}
                        onClick={() => {
                          setStyle(option);
                          setPlan(null);
                        }}
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className={`ci-group${prompt.trim().length > 2 ? " is-done" : ""}`}>
                <div className="ci-group-h">
                  <span className="n">{step++}</span>
                  {mode === "image" ? "Edit direction" : "Prompt"}
                </div>
                <div className="ci-prompt">
                  <textarea
                    maxLength={2000}
                    placeholder={
                      mode === "image"
                        ? "Keep the same cream jar, move it to a bright bathroom shelf with soft morning light."
                        : "Packaging shot of my cream jar on a bathroom shelf, soft morning light, readable label."
                    }
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    aria-label={mode === "image" ? "Edit direction" : "Prompt"}
                  />
                  <div className="ci-prompt-tools">
                    <button
                      type="button"
                      className="ci-improve"
                      onClick={() => void improveWithDirector()}
                      disabled={busy}
                    >
                      <Wand2 className="size-3.5" />
                      Director
                    </button>
                    <span>{prompt.length} / 2,000</span>
                  </div>
                </div>
                {originalPrompt ? (
                  <button
                    type="button"
                    className="ci-link"
                    onClick={() => {
                      setPrompt(originalPrompt);
                      setOriginalPrompt(null);
                    }}
                  >
                    Undo Director prompt
                  </button>
                ) : null}
              </div>
            )}

            <div className="ci-composer" aria-label="Attachments">
              <div className="ci-composer-bar">
                <button
                  ref={addRef}
                  type="button"
                  className="ci-plus"
                  aria-label="Add"
                  aria-haspopup="menu"
                  aria-expanded={pickOpen}
                  onClick={() => setPickOpen((v) => !v)}
                >
                  <Plus className="size-4" strokeWidth={2.2} />
                </button>
                <span className="ci-composer-hint">
                  Attach a photo, pick from Assets, jump to video, or run AI Director
                </span>
              </div>
              {pickOpen ? (
                <div ref={pickRef} className="ci-pick" role="menu" aria-label="Add">
                  <button
                    type="button"
                    className="ci-pick-item"
                    role="menuitem"
                    onClick={() => fileRef.current?.click()}
                  >
                    <Upload className="size-4" />
                    <span>
                      <b>Upload</b>
                      <span>PNG, JPG or WebP</span>
                    </span>
                  </button>
                  <input
                    ref={fileRef}
                    type="file"
                    accept={ACCEPT}
                    className="sr-only"
                    tabIndex={-1}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) void uploadReference(file);
                      e.target.value = "";
                    }}
                  />
                  <button
                    type="button"
                    className="ci-pick-item"
                    role="menuitem"
                    onClick={() => {
                      setPickOpen(false);
                      setAssetsOpen(true);
                      void loadAssets();
                    }}
                  >
                    <ImageIcon className="size-4" />
                    <span>
                      <b>Image</b>
                      <span>Pick from Assets</span>
                    </span>
                  </button>
                  <button
                    type="button"
                    className="ci-pick-item"
                    role="menuitem"
                    onClick={() => {
                      setPickOpen(false);
                      if (resultUrl || refPreview) {
                        saveCreateDraft({
                          mode: "image",
                          idea: workingPrompt.trim() || undefined,
                          image: {
                            name: title || "Image",
                            previewUrl: resultUrl || refPreview || "",
                          },
                        });
                      }
                      router.push("/studio/video");
                    }}
                  >
                    <Clapperboard className="size-4" />
                    <span>
                      <b>Video</b>
                      <span>Continue in Create video</span>
                    </span>
                  </button>
                  <button
                    type="button"
                    className="ci-pick-item"
                    role="menuitem"
                    onClick={() => void improveWithDirector()}
                  >
                    <Wand2 className="size-4" />
                    <span>
                      <b>AI Director</b>
                      <span>Improve the prompt · free</span>
                    </span>
                  </button>
                </div>
              ) : null}
            </div>

            <div className={`ci-group${curModel ? " is-done" : ""}`}>
              <div className="ci-group-h">
                <span className="n">{step++}</span>
                Model
                {curModel ? (
                  <span className="ci-val">
                    {friendlyImageModelName(curModel.slug, curModel.displayName)}
                  </span>
                ) : null}
              </div>
              {models.length ? (
                <div className="ci-models" role="radiogroup" aria-label="Image model">
                  {models.map((m) => (
                    <button
                      key={m.slug}
                      type="button"
                      role="radio"
                      aria-checked={modelSlug === m.slug}
                      className={`ci-model${modelSlug === m.slug ? " is-on" : ""}`}
                      onClick={() => {
                        setModelSlug(m.slug);
                        if (m.aspectRatios?.[0]) setAspect(m.aspectRatios[0]);
                        if (m.resolutions?.[0]) setResolution(m.resolutions[0]);
                      }}
                    >
                      <span>
                        <b>{friendlyImageModelName(m.slug, m.displayName)}</b>
                        <span className="ci-model-cap">{friendlyImageModelHint(m.slug)}</span>
                      </span>
                      <span className="ci-model-price">{estimateImageCredits(m.slug)} cr</span>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="ci-muted">No enabled image model yet.</p>
              )}
            </div>

            <div className={`ci-group${curModel ? " is-done" : ""}`}>
              <div className="ci-group-h">
                <span className="n">{step++}</span>
                Format
                {curModel ? <span className="ci-val">{aspect}</span> : null}
              </div>
              {curModel ? (
                <>
                  <div className="ci-set">
                    <div className="ci-label">Aspect ratio</div>
                    <div className="ci-chips" role="radiogroup" aria-label="Aspect ratio">
                      {(aspects.length ? aspects : DEFAULT_ASPECTS).map((a) => (
                        <button
                          key={a}
                          type="button"
                          role="radio"
                          aria-checked={aspect === a}
                          className={`ci-chip${aspect === a ? " is-on" : ""}`}
                          onClick={() => setAspect(a)}
                        >
                          {a}
                        </button>
                      ))}
                    </div>
                  </div>
                  {supportsResolution ? (
                    <div className="ci-set">
                      <div className="ci-label">Resolution</div>
                      <div className="ci-chips" role="radiogroup" aria-label="Resolution">
                        {resolutions.map((r) => (
                          <button
                            key={r}
                            type="button"
                            role="radio"
                            aria-checked={resolution === r}
                            className={`ci-chip${resolution === r ? " is-on" : ""}`}
                            onClick={() => setResolution(r)}
                          >
                            {r}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : null}
                  {supportsQuality ? (
                    <div className="ci-set">
                      <div className="ci-label">Quality</div>
                      <div className="ci-chips" role="radiogroup" aria-label="Quality">
                        {(["auto", "low", "medium", "high"] as const).map((q) => (
                          <button
                            key={q}
                            type="button"
                            role="radio"
                            aria-checked={quality === q}
                            className={`ci-chip${quality === q ? " is-on" : ""}`}
                            onClick={() => setQuality(q)}
                          >
                            {q}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </>
              ) : (
                <p className="ci-muted">Choose a model first.</p>
              )}
            </div>

            <div className="ci-director">
              <span>
                <b>SHALMAD Director first</b>
                <span>
                  {directorOn
                    ? "Free. Turns your choices into a model-ready image prompt."
                    : "Off: your exact words go to the model."}
                </span>
              </span>
              <button
                type="button"
                className="ci-switch"
                role="switch"
                aria-checked={directorOn}
                aria-label="SHALMAD Director plans the image first"
                onClick={() => setDirectorOn((v) => !v)}
              >
                <i />
              </button>
            </div>
          </div>

          <div className="ci-foot">
            <button
              type="button"
              className="ci-gen"
              disabled={busy || Boolean(missing) || shortCredits}
              onClick={() => void generate()}
            >
              <span>
                <ArrowRight className="size-4" />
                {busy ? "Generating…" : "Generate image"}
              </span>
              <span className="cr">{cost} cr</span>
            </button>
            <p className={`ci-status${statusKind === "err" ? " is-err" : statusKind === "ok" ? " is-ok" : ""}`}>
              {status || statusLine()}
            </p>
          </div>
        </section>

        <section className="ci-stage" aria-label="Preview">
          <div className="ci-stage-bar">
            <input
              className="ci-title-input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              aria-label="Image title"
            />
            <span className="ci-saved">
              {resultUrl ? "Ready" : generationId ? "Generating" : "Draft"}
            </span>
          </div>
          <div className="ci-stage-body">
            <div
              className={`ci-frame${resultUrl || plan?.improvedPrompt ? " has-content" : ""}`}
              style={{ aspectRatio: aspect.replace(":", " / ") }}
            >
              {resultUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={resultUrl} alt={title || "Generated image"} />
              ) : plan?.improvedPrompt ? (
                <div className="ci-plan">
                  <h3>Director prompt</h3>
                  <p>{plan.improvedPrompt}</p>
                  {plan.risks?.length ? (
                    <ul>
                      {plan.risks.slice(0, 4).map((risk) => (
                        <li key={risk}>{risk}</li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              ) : (
                <p>
                  {mode === "product"
                    ? "Pick what / where / style. Preview shows the Director prompt before credits are spent."
                    : mode === "image"
                      ? "Upload a photo, describe the edit, then Generate."
                      : "Write a brief. Director can improve it before generation."}
                </p>
              )}
            </div>
          </div>
          <div className="ci-stage-foot">
            {resultUrl ? (
              <div className="ci-actions">
                <a className="ci-action" href={resultUrl} download={`${title || "shalmad-image"}.png`} target="_blank" rel="noreferrer">
                  Download
                </a>
                <button type="button" className="ci-action is-primary" onClick={continueToVideo}>
                  Animate in video
                </button>
                <Link href="/studio/generations" className="ci-action">
                  Generations
                </Link>
              </div>
            ) : (
              <span>
                {mode === "product"
                  ? "Product path: Photo → Three choices → Model → Format → Generate."
                  : mode === "image"
                    ? "Image to Image: Reference → Edit direction → Model → Format → Generate."
                    : "Text to Image: Prompt → Model → Format → Generate."}
              </span>
            )}
          </div>
        </section>
      </div>

      {assetsOpen ? (
        <div className="ci-modal" role="dialog" aria-modal="true" aria-label="Pick an image">
          <button
            type="button"
            className="ci-modal-bg"
            aria-label="Close"
            onClick={() => setAssetsOpen(false)}
          />
          <div className="ci-modal-card">
            <div className="ci-modal-h">
              <h2>Assets</h2>
              <button
                type="button"
                className="ci-icon-btn"
                aria-label="Close assets"
                onClick={() => setAssetsOpen(false)}
              >
                <X className="size-4" />
              </button>
            </div>
            {assets.length ? (
              <div className="ci-asset-grid">
                {assets.map((asset) => (
                  <button
                    key={asset.id}
                    type="button"
                    className="ci-asset"
                    onClick={() => {
                      if (!asset.publicUrl) return;
                      setRefPreview(asset.publicUrl);
                      setRefUrl(asset.publicUrl);
                      setRefName(asset.originalFilename || "Asset");
                      setMode((m) => (m === "text" ? "image" : m));
                      setAssetsOpen(false);
                    }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={asset.publicUrl || ""} alt="" />
                    <span>{asset.originalFilename || "Image"}</span>
                  </button>
                ))}
              </div>
            ) : (
              <p className="ci-muted" style={{ padding: 16 }}>
                No public image assets yet. Upload a photo, or configure R2 public URLs.
              </p>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
