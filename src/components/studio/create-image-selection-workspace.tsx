"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, ImageIcon, Upload, Wand2, X } from "lucide-react";

import { estimateImageCredits, friendlyImageModelHint, friendlyImageModelName } from "@/lib/image-credit-cost";
import { saveCreateDraft } from "@/lib/create-draft";
import { AppError } from "@/server/errors/app-error";

type Mode = "text_to_image" | "image_to_image";

type ModelRow = {
  id: string;
  slug: string;
  displayName: string;
  provider: string;
  modality: string;
  enabled: boolean;
  available: boolean;
  aspectRatios: string[];
  resolutions: string[];
  outputTypes?: string[];
  inputTypes?: string[];
  unavailableReason?: string;
};

type AssetRow = {
  id: string;
  kind: string;
  originalFilename?: string;
  publicUrl?: string | null;
};

const ACCEPT = "image/png,image/jpeg,image/webp";
const DEFAULT_ASPECTS = ["1:1", "4:5", "9:16", "16:9"];
const DEFAULT_RESOLUTIONS = ["1K", "2K", "4K"];
const DEFAULT_QUALITY: Array<"auto" | "low" | "medium" | "high"> = ["auto", "low", "medium", "high"];

function formatLabel(mode: Mode) {
  return mode === "text_to_image" ? "Text → Image" : "Image → Image";
}

function readFileAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not read the file."));
    reader.readAsDataURL(file);
  });
}

export function CreateImageSelectionWorkspace({
  credits,
}: {
  credits: number;
}) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);

  const [mode, setMode] = useState<Mode>("text_to_image");
  const [prompt, setPrompt] = useState("");

  const [refPreview, setRefPreview] = useState<string | null>(null);
  const [refUrl, setRefUrl] = useState<string | null>(null);
  const [refName, setRefName] = useState("");

  const [models, setModels] = useState<ModelRow[]>([]);
  const [modelSlug, setModelSlug] = useState<string | null>(null);
  const curModel = useMemo(() => models.find((m) => m.slug === modelSlug) || null, [models, modelSlug]);

  const aspects = curModel?.aspectRatios?.length ? curModel.aspectRatios : DEFAULT_ASPECTS;
  const resolutions = curModel?.resolutions?.length ? curModel.resolutions : DEFAULT_RESOLUTIONS;
  const supportsResolution = Boolean(resolutions?.length);
  const supportsQuality = Boolean((curModel?.slug || "").toLowerCase().includes("gpt-image"));

  const [aspect, setAspect] = useState(DEFAULT_ASPECTS[0]);
  const [resolution, setResolution] = useState(resolutions[0] || DEFAULT_RESOLUTIONS[1]);
  const [quality, setQuality] = useState<"auto" | "low" | "medium" | "high">("auto");

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [directorOn, setDirectorOn] = useState(true);
  const [planText, setPlanText] = useState<string | null>(null);

  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string>("");
  const [statusKind, setStatusKind] = useState<"idle" | "err" | "ok">("idle");

  const [generationId, setGenerationId] = useState<string | null>(null);
  const [resultUrl, setResultUrl] = useState<string | null>(null);

  const [assetPickOpen, setAssetPickOpen] = useState(false);
  const [assets, setAssets] = useState<AssetRow[]>([]);

  const creditBalance = credits;
  const cost = estimateImageCredits(modelSlug);
  const shortCredits = cost > creditBalance;

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/models", { cache: "no-store" });
        const data = (await res.json()) as { ok?: boolean; models?: ModelRow[] };
        if (cancelled || !data.ok || !data.models) return;

        const image = data.models
          .filter(
            (m) =>
              m.enabled &&
              m.available !== false &&
              (m.modality === "image" || m.outputTypes?.includes("image")),
          )
          .sort((a, b) => a.displayName.localeCompare(b.displayName));

        setModels(image);
        const initial = image[0]?.slug || null;
        setModelSlug((prev) => prev || initial);
      } catch {
        /* ignored */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!curModel) return;
    if (curModel.aspectRatios?.[0]) setAspect(curModel.aspectRatios[0]);
    if (curModel.resolutions?.[0]) setResolution(curModel.resolutions[0]);
  }, [curModel]);

  const canGenerate = useMemo(() => {
    if (!curModel) return false;
    if (shortCredits) return false;
    if (prompt.trim().length < 3) return false;
    if (mode === "image_to_image" && !(refUrl || refPreview)) return false;
    if (!aspects.includes(aspect)) return false;
    return true;
  }, [curModel, shortCredits, prompt, mode, refUrl, refPreview, aspects, aspect]);

  async function loadAssets() {
    try {
      const res = await fetch("/api/assets");
      const data = (await res.json()) as { ok?: boolean; assets?: AssetRow[] };
      if (data.ok && data.assets) setAssets(data.assets.filter((a) => a.kind === "image" && a.publicUrl));
    } catch {
      setAssets([]);
    }
  }

  async function uploadReference(file: File) {
    const preview = await readFileAsDataUrl(file);
    setRefPreview(preview);
    setRefName(file.name);

    // Best effort upload to R2 public url for better OpenRouter reference reliability.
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
        upload?: { url: string; publicUrl?: string | null } | null;
      };
      if (!res.ok || !data.ok || data.unavailable || !data.upload?.url) return;

      const put = await fetch(data.upload.url, {
        method: "PUT",
        headers: { "Content-Type": file.type || "image/jpeg" },
        body: file,
      });
      if (put.ok && data.upload.publicUrl) setRefUrl(data.upload.publicUrl);
    } catch {
      // If R2 upload fails, we still have the dataURL fallback in refPreview.
    }
  }

  async function improveWithDirector() {
    if (!directorOn) return;
    if (prompt.trim().length < 3) {
      setStatusKind("err");
      setStatus("Write a short prompt first.");
      return;
    }

    setBusy(true);
    setStatusKind("idle");
    setStatus("SHALMAD Director is improving the image prompt…");
    setPlanText(null);
    try {
      const res = await fetch("/api/director/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idea: prompt.trim(),
          mode: "image",
          hasReferenceImage: Boolean(refPreview || refUrl),
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        unavailable?: boolean;
        message?: string;
        plan?: { improvedPrompt?: string };
        error?: { message?: string };
      };
      if (!res.ok || !data.ok) throw new Error(data.error?.message || "Director failed.");
      if (data.unavailable) {
        setStatusKind("err");
        setStatus(data.message || "Director unavailable.");
        return;
      }
      const improved = data.plan?.improvedPrompt;
      if (improved) {
        setPlanText(improved);
      }
      setStatusKind("ok");
      setStatus("Director prompt is ready.");
    } catch (e) {
      setStatusKind("err");
      setStatus(e instanceof AppError ? e.publicMessage : "Couldn’t reach Director. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function generate() {
    if (!canGenerate || !curModel) return;

    setBusy(true);
    setStatusKind("idle");
    setStatus("Sending your image request…");
    setGenerationId(null);
    setResultUrl(null);

    try {
      let finalPrompt = prompt.trim();
      if (directorOn && planText) finalPrompt = planText;

      const reference = mode === "image_to_image" ? refUrl || refPreview || null : null;
      const payload: Record<string, unknown> = {
        type: "image",
        prompt: finalPrompt,
        modelSlug: curModel.slug,
        aspectRatio: aspect,
        resolution: supportsResolution ? resolution : undefined,
        quality: supportsQuality ? quality : undefined,
        mode,
        ...(reference ? { referenceImageUrls: [reference] } : {}),
      };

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
        error?: { message?: string };
      };

      if (!res.ok || !data.ok) {
        setStatusKind("err");
        setStatus(data.error?.message || "We couldn’t start generation.");
        return;
      }
      if (data.unavailable) {
        setStatusKind("err");
        setStatus(data.message || "No image model available.");
        return;
      }

      setGenerationId(data.generation?.id || null);

      if (data.generation?.status === "completed" && data.generation.previewUrl) {
        setResultUrl(data.generation.previewUrl);
        setStatusKind("ok");
        setStatus("Image ready.");
        return;
      }

      // Poll until the generation completes.
      await pollUntilDone(data.generation?.id);
    } catch {
      setStatusKind("err");
      setStatus("Can’t reach the generation API. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function pollUntilDone(id?: string) {
    if (!id) return;
    for (let i = 0; i < 40; i++) {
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
        const url = data.generation.inputs?.previewUrl || null;
        setResultUrl(url);
        setStatusKind("ok");
        setStatus(data.generation.safeErrorMessage || "Image ready.");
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

  function animateInVideo() {
    if (!resultUrl) return;
    saveCreateDraft({
      mode: "image",
      idea: prompt.trim() || undefined,
      image: { name: "Generated image", previewUrl: resultUrl },
    });
    router.push("/studio/image?media=video");
  }

  return (
    <div className="cim-root">
      <div className="cim-top">
        <div className="cim-titleWrap">
          <h1 className="cim-title">Create</h1>
          <div className="cim-chip">{formatLabel(mode)} · {curModel ? friendlyImageModelName(curModel.slug, curModel.displayName) : "Model"}</div>
        </div>
        <div className="cim-topRight">
          <button
            type="button"
            className="cim-select"
            onClick={() => setSettingsOpen(true)}
            aria-haspopup="dialog"
            aria-expanded={settingsOpen}
          >
            <span>{aspect} · {supportsResolution ? resolution : "Auto"}{supportsQuality ? ` · ${quality}` : ""}</span>
            <ChevronDown className="size-4" />
          </button>
        </div>
      </div>

      <div className="cim-body">
        <div className="cim-left">
          <div className="cim-group">
            <label className="cim-label">Your prompt</label>
            <textarea
              className="cim-textarea"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder={
                mode === "text_to_image"
                  ? "Describe the image you want. (Keep it product-focused with readable label if applicable.)"
                  : "Describe the changes you want from the reference image."
              }
              maxLength={2000}
            />

            <div className="cim-row">
              <button
                type="button"
                className="cim-director"
                disabled={busy}
                onClick={() => void improveWithDirector()}
              >
                <Wand2 className="size-4" />
                Director
              </button>
              <span className="cim-count">{prompt.length} / 2,000</span>
            </div>

            {planText ? (
              <div className="cim-plan">
                <div className="cim-planTitle">Director prompt</div>
                <div className="cim-planText">{planText}</div>
                <button type="button" className="cim-undo" onClick={() => setPlanText(null)}>
                  Undo
                </button>
              </div>
            ) : null}
          </div>

          {mode === "image_to_image" ? (
            <div className="cim-group">
              <div className="cim-labelRow">
                <label className="cim-label">Reference image</label>
              </div>
              {refPreview ? (
                <div className="cim-ref">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={refPreview} alt="" />
                  <div className="cim-refText">
                    <b>{refName || "Reference"}</b>
                    <span>Used for image-to-image</span>
                  </div>
                  <button
                    type="button"
                    className="cim-refX"
                    aria-label="Remove reference"
                    onClick={() => {
                      setRefPreview(null);
                      setRefUrl(null);
                      setRefName("");
                    }}
                  >
                    <X className="size-4" />
                  </button>
                </div>
              ) : (
                <label className={`cim-drop ${mode === "image_to_image" ? "" : ""}`}>
                  <input
                    ref={fileRef}
                    type="file"
                    accept={ACCEPT}
                    onChange={(e) => {
                      const file = e.target.files?.[0] || null;
                      if (!file) return;
                      void uploadReference(file);
                      e.target.value = "";
                    }}
                  />
                  <Upload className="size-5" />
                  <span>
                    <b>Upload the reference image</b>
                    <span>PNG, JPG or WebP</span>
                  </span>
                </label>
              )}
              <div className="cim-assetsHint">
                Want to reuse a product photo?{" "}
                <button type="button" className="cim-link" onClick={() => void (async () => { setAssetPickOpen(true); await loadAssets(); })()}>
                  Pick from Assets
                </button>
              </div>
            </div>
          ) : null}

          <div className="cim-actions">
            <button
              type="button"
              className="cim-generate"
              disabled={busy || !canGenerate}
              onClick={() => void generate()}
            >
              <span>
                {busy ? "Generating…" : "Generate"}
              </span>
              <span className="cim-cr">{cost} cr</span>
            </button>
            <p className={`cim-status ${statusKind === "err" ? "is-err" : statusKind === "ok" ? "is-ok" : ""}`}>
              {status || (shortCredits ? `You have ${creditBalance} credits · ${cost - creditBalance} more needed` : `You have ${creditBalance} credits left after this`)}
            </p>
          </div>
        </div>

        <div className="cim-preview">
          <div className="cim-frame" style={{ aspectRatio: aspect.replace(":", " / ") }}>
            {resultUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={resultUrl} alt="Generated" />
            ) : (
              <div className="cim-empty">
                {generationId ? "Generation running…" : "Preview will appear here."}
              </div>
            )}
          </div>

          {resultUrl ? (
            <div className="cim-previewActions">
              <a className="cim-action" href={resultUrl} target="_blank" rel="noreferrer">
                Open
              </a>
              <button type="button" className="cim-action cim-actionPrimary" onClick={animateInVideo}>
                Animate in video
              </button>
            </div>
          ) : null}
        </div>
      </div>

      {settingsOpen ? (
        <div className="cim-modal" role="dialog" aria-modal="true" aria-label="Image settings">
          <button type="button" className="cim-modalBg" aria-label="Close" onClick={() => setSettingsOpen(false)} />
          <div className="cim-modalCard">
            <div className="cim-modalHead">
              <b>Selection</b>
              <button type="button" className="cim-iconBtn" onClick={() => setSettingsOpen(false)} aria-label="Close">
                <X className="size-4" />
              </button>
            </div>

            <div className="cim-modalBody">
              <div className="cim-section">
                <div className="cim-sectionTitle">Choose mode</div>
                <div className="cim-chipRow">
                  <button
                    type="button"
                    className={`cim-modeChip ${mode === "text_to_image" ? "is-on" : ""}`}
                    onClick={() => setMode("text_to_image")}
                  >
                    Text → Image
                  </button>
                  <button
                    type="button"
                    className={`cim-modeChip ${mode === "image_to_image" ? "is-on" : ""}`}
                    onClick={() => setMode("image_to_image")}
                  >
                    Image → Image
                  </button>
                </div>
              </div>

              <div className="cim-section">
                <div className="cim-sectionTitle">Model</div>
                {models.length ? (
                  <div className="cim-modelList">
                    {models.slice(0, 6).map((m) => (
                      <button
                        key={m.slug}
                        type="button"
                        className={`cim-modelRow ${modelSlug === m.slug ? "is-on" : ""}`}
                        onClick={() => setModelSlug(m.slug)}
                      >
                        <div className="cim-modelRowLeft">
                          <b>{friendlyImageModelName(m.slug, m.displayName)}</b>
                          <span>{friendlyImageModelHint(m.slug)}</span>
                        </div>
                        <div className="cim-modelRowRight">{estimateImageCredits(m.slug)} cr</div>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="cim-muted">No image models available.</div>
                )}
              </div>

              <div className="cim-section">
                <div className="cim-sectionTitle">Format</div>
                <div className="cim-chipRow">
                  {aspects.map((a) => (
                    <button
                      key={a}
                      type="button"
                      className={`cim-chip ${aspect === a ? "is-on" : ""}`}
                      onClick={() => setAspect(a)}
                    >
                      {a}
                    </button>
                  ))}
                </div>
                {supportsResolution ? (
                  <div className="cim-subSection">
                    <div className="cim-subTitle">Resolution</div>
                    <div className="cim-chipRow">
                      {resolutions.map((r) => (
                        <button
                          key={r}
                          type="button"
                          className={`cim-chip ${resolution === r ? "is-on" : ""}`}
                          onClick={() => setResolution(r)}
                        >
                          {r}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null}
                {supportsQuality ? (
                  <div className="cim-subSection">
                    <div className="cim-subTitle">Quality</div>
                    <div className="cim-chipRow">
                      {DEFAULT_QUALITY.map((q) => (
                        <button
                          key={q}
                          type="button"
                          className={`cim-chip ${quality === q ? "is-on" : ""}`}
                          onClick={() => setQuality(q)}
                        >
                          {q}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {assetPickOpen ? (
        <div className="cim-modal cim-modalSmall" role="dialog" aria-modal="true" aria-label="Pick asset">
          <button type="button" className="cim-modalBg" aria-label="Close" onClick={() => setAssetPickOpen(false)} />
          <div className="cim-modalCard">
            <div className="cim-modalHead">
              <b>Assets</b>
              <button type="button" className="cim-iconBtn" onClick={() => setAssetPickOpen(false)} aria-label="Close">
                <X className="size-4" />
              </button>
            </div>
            <div className="cim-assetGrid">
              {assets.length ? (
                assets.slice(0, 12).map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    className="cim-asset"
                    onClick={() => {
                      if (!a.publicUrl) return;
                      setRefPreview(a.publicUrl);
                      setRefUrl(a.publicUrl);
                      setRefName(a.originalFilename || "Asset");
                      setAssetPickOpen(false);
                      setMode("image_to_image");
                    }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={a.publicUrl || ""} alt="" />
                    <span>{a.originalFilename || "Image"}</span>
                  </button>
                ))
              ) : (
                <div className="cim-muted">No public images found.</div>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

