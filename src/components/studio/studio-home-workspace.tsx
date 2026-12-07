"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowUp,
  Check,
  ChevronDown,
  Clapperboard,
  CreditCard,
  Download,
  ImageIcon,
  Loader2,
  Mic,
  Plus,
  RefreshCw,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  Upload,
  X,
  Zap,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  estimateImageCredits,
  friendlyImageModelHint,
  friendlyImageModelName,
} from "@/lib/image-credit-cost";
import {
  estimateVideoCredits,
  friendlyVideoModelHint,
  friendlyVideoModelName,
} from "@/lib/video-credit-cost";
import { cn } from "@/lib/utils";

const ACCEPT = "image/png,image/jpeg,image/webp";
const DEFAULT_SIZE = "4:5" as const;
const DEFAULT_VIDEO_ASPECT = "9:16";
const DEFAULT_VIDEO_SECS = 4;
const DEFAULT_VIDEO_DURATIONS = [4, 5, 6, 8, 10];
const DEFAULT_VIDEO_ASPECTS = ["9:16", "1:1", "16:9", "4:5"];

function pickVideoDurations(modelDurations?: number[]) {
  const allowed = new Set(DEFAULT_VIDEO_DURATIONS);
  const fromModel = (modelDurations || []).filter((n) => allowed.has(n) && n > 0);
  return fromModel.length ? fromModel : DEFAULT_VIDEO_DURATIONS;
}

type MediaKind = "image" | "video";

type ModelRow = {
  id: string;
  slug: string;
  displayName: string;
  modality: string;
  enabled: boolean;
  available: boolean;
  outputTypes?: string[];
  aspectRatios?: string[];
  durationsSeconds?: number[];
};

type AssetRow = {
  id: string;
  kind: string;
  originalFilename?: string;
  publicUrl?: string | null;
};

type Attachment = {
  name: string;
  previewUrl: string;
  publicUrl?: string | null;
  source: "upload" | "asset";
};

type ChatMessage =
  | {
      id: string;
      role: "user";
      text: string;
      attachmentPreview?: string | null;
      media: MediaKind;
    }
  | {
      id: string;
      role: "assistant";
      status: "generating" | "ready" | "failed";
      text?: string;
      promptUsed?: string;
      media?: MediaKind;
      imageUrls?: string[];
      videoUrls?: string[];
      generationId?: string | null;
      modelSlug?: string | null;
      credits?: number;
      error?: string;
      sourceUserText?: string;
      sourceReference?: string | null;
    };

function readFileAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not read the file."));
    reader.readAsDataURL(file);
  });
}

function uid() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function playableVideoUrls(urls: string[], generationId?: string | null) {
  return urls.map((url) => {
    if (/openrouter\.ai\/api\/v1\/videos\/.+\/content/i.test(url) && generationId) {
      return `/api/generations/${generationId}/video`;
    }
    return url;
  });
}

export function StudioHomeWorkspace({ credits }: { credits: number }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const fileRef = useRef<HTMLInputElement>(null);
  const threadRef = useRef<HTMLDivElement>(null);

  const [idea, setIdea] = useState("");
  const [media, setMedia] = useState<MediaKind>("image");
  const [modeChip, setModeChip] = useState<MediaKind | null>(null);
  const [attachment, setAttachment] = useState<Attachment | null>(null);
  const [videoSecs, setVideoSecs] = useState(DEFAULT_VIDEO_SECS);
  const [videoAspect, setVideoAspect] = useState(DEFAULT_VIDEO_ASPECT);

  const [assetOpen, setAssetOpen] = useState(false);

  const [imageModels, setImageModels] = useState<ModelRow[]>([]);
  const [videoModels, setVideoModels] = useState<ModelRow[]>([]);
  const [modelSlug, setModelSlug] = useState<string | null>(null);
  const [assets, setAssets] = useState<AssetRow[]>([]);
  const [creditBalance, setCreditBalance] = useState(credits);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [feedback, setFeedback] = useState<Record<string, "up" | "down" | undefined>>({});

  const activeMedia: MediaKind = modeChip || media;
  const models = activeMedia === "video" ? videoModels : imageModels;

  const curModel = useMemo(
    () => models.find((m) => m.slug === modelSlug) || null,
    [models, modelSlug],
  );
  const videoDurations = pickVideoDurations(curModel?.durationsSeconds);
  const videoAspects = curModel?.aspectRatios?.length
    ? curModel.aspectRatios
    : DEFAULT_VIDEO_ASPECTS;
  const cost =
    activeMedia === "video"
      ? estimateVideoCredits(videoSecs, modelSlug)
      : estimateImageCredits(modelSlug);
  const shortCredits = cost > creditBalance;
  const canSend =
    !busy &&
    (idea.trim().length > 0 || Boolean(attachment)) &&
    Boolean(curModel) &&
    !shortCredits;

  useEffect(() => {
    if (searchParams.get("new") !== "1") return;
    setMessages([]);
    setIdea("");
    setAttachment(null);
    setModeChip(null);
    setStatus("");
    setBusy(false);
    setMedia("image");
    setFeedback({});
    router.replace("/studio");
  }, [searchParams, router]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/models", { cache: "no-store" });
        const data = (await res.json()) as { ok?: boolean; models?: ModelRow[] };
        if (cancelled || !data.ok || !data.models) return;

        const usable = data.models.filter((m) => m.available !== false);

        const bySlug = (slug: string) =>
          usable.find((m) => m.slug.toLowerCase() === slug.toLowerCase()) || null;

        const pickFirst = (slugs: string[]) => {
          for (const slug of slugs) {
            const hit = bySlug(slug);
            if (hit) return hit;
          }
          // Fallback: substring match on enabled rows only
          for (const slug of slugs) {
            const hit = usable.find(
              (m) =>
                m.enabled &&
                m.slug.toLowerCase().includes(slug.toLowerCase().split("/").pop() || slug),
            );
            if (hit) return hit;
          }
          return null;
        };

        // Exactly two image models — GPT Image + Nano Banana
        const gpt =
          pickFirst(["openai/gpt-image-2", "openai/gpt-image-2.5-flare", "openai/gpt-image-2.6-flare"]) ||
          usable.find((m) => m.enabled && /^openai\/gpt-image-2$/i.test(m.slug)) ||
          usable.find((m) => m.enabled && /\/gpt-image-2$/i.test(m.slug));

        const nano =
          pickFirst([
            "google/gemini-3-pro-image",
            "google/gemini-3-pro-image-preview",
            "google/gemini-2.5-flash-image",
            "google/gemini-nano-banana-2.1",
            "google/gemini-3.1-flash-image",
          ]) ||
          usable.find(
            (m) =>
              m.enabled &&
              (m.slug.toLowerCase().includes("gemini-3-pro-image") ||
                m.slug.toLowerCase().includes("nano-banana") ||
                m.slug.toLowerCase() === "google/gemini-2.5-flash-image"),
          );

        const image = [gpt, nano].filter((m): m is ModelRow => Boolean(m));

        const preferVideo = [
          pickFirst([
            "bytedance/seedance-2.0-mini",
            "bytedance/seedance-2.0-fast",
            "bytedance/seedance-2.5-flash",
            "bytedance/seedance-2.5",
            "bytedance/seedance-2.0",
          ]),
          pickFirst([
            "google/gemini-omni-1.2-flash",
            "google/veo-3.1-fast",
            "google/veo-3.1-lite",
            "google/veo-3.1",
          ]),
          pickFirst(["minimax/hailuo-3", "kwaivgi/kling-v4.0"]),
        ].filter((m): m is ModelRow => Boolean(m));

        const isVideoSlug = (slug: string) =>
          /seedance|kling|gemini-omni|veo|runway|minimax|hailuo|luma/i.test(slug);
        const videoPool = usable.filter(
          (m) =>
            m.enabled &&
            (m.modality === "video" || m.outputTypes?.includes("video")) &&
            isVideoSlug(m.slug),
        );
        const videoSeen = new Set(preferVideo.map((m) => m.slug));
        const video = [
          ...preferVideo,
          ...videoPool
            .filter((m) => !videoSeen.has(m.slug))
            .sort((a, b) => a.displayName.localeCompare(b.displayName)),
        ].slice(0, 4);

        setImageModels(image);
        setVideoModels(video);
        setModelSlug((prev) => prev || image[0]?.slug || video[0]?.slug || null);
        const firstDurations = pickVideoDurations(video[0]?.durationsSeconds);
        setVideoSecs(firstDurations.includes(DEFAULT_VIDEO_SECS) ? DEFAULT_VIDEO_SECS : firstDurations[0]);
        if (video[0]?.aspectRatios?.includes(DEFAULT_VIDEO_ASPECT)) {
          setVideoAspect(DEFAULT_VIDEO_ASPECT);
        } else if (video[0]?.aspectRatios?.[0]) {
          setVideoAspect(video[0].aspectRatios[0]);
        }
      } catch {
        /* ignore */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const list = activeMedia === "video" ? videoModels : imageModels;
    if (!list.length) return;
    if (!list.some((m) => m.slug === modelSlug)) {
      setModelSlug(list[0]?.slug || null);
    }
  }, [activeMedia, imageModels, videoModels, modelSlug]);

  useEffect(() => {
    if (activeMedia !== "video" || !curModel) return;
    const durs = pickVideoDurations(curModel.durationsSeconds);
    if (!durs.includes(videoSecs)) {
      setVideoSecs(durs.includes(DEFAULT_VIDEO_SECS) ? DEFAULT_VIDEO_SECS : durs[0]);
    }
    if (curModel.aspectRatios?.length && !curModel.aspectRatios.includes(videoAspect)) {
      setVideoAspect(
        curModel.aspectRatios.includes(DEFAULT_VIDEO_ASPECT)
          ? DEFAULT_VIDEO_ASPECT
          : curModel.aspectRatios[0] || DEFAULT_VIDEO_ASPECT,
      );
    }
  }, [activeMedia, curModel, videoSecs, videoAspect]);

  useEffect(() => {
    if (!threadRef.current) return;
    threadRef.current.scrollTop = threadRef.current.scrollHeight;
  }, [messages, busy]);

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

  async function uploadReference(file: File) {
    if (!ACCEPT.split(",").includes(file.type)) return;
    const previewUrl = await readFileAsDataUrl(file);
    const name = file.name.replace(/\.[^.]+$/, "") || "Reference";
    setAttachment({ name, previewUrl, source: "upload" });
    // Keep current media mode: upload in Video = image-to-video first frame.
    if (activeMedia !== "video") {
      setMedia("image");
      setModeChip("image");
    } else {
      setMedia("video");
      setModeChip("video");
    }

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
      if (put.ok && data.upload.publicUrl) {
        setAttachment((prev) =>
          prev ? { ...prev, publicUrl: data.upload?.publicUrl || null } : prev,
        );
      }
    } catch {
      /* data URL fallback */
    }
  }

  async function pollUntilDone(id: string, opts?: { maxTries?: number; intervalMs?: number }) {
    const maxTries = opts?.maxTries ?? 90;
    const intervalMs = opts?.intervalMs ?? 2000;
    for (let i = 0; i < maxTries; i++) {
      await new Promise((r) => setTimeout(r, intervalMs));
      const res = await fetch(`/api/generations/${id}`);
      const data = (await res.json()) as {
        ok?: boolean;
        generation?: {
          status: string;
          safeErrorMessage?: string;
          modelSlug?: string;
          creditsCharged?: number;
          inputs?: { previewUrl?: string | null; outputUrls?: string[] };
        };
      };
      if (!data.ok || !data.generation) continue;
      if (data.generation.status === "completed") {
        const urls = [
          ...(data.generation.inputs?.outputUrls || []),
          data.generation.inputs?.previewUrl || null,
        ].filter((u): u is string => Boolean(u));
        return {
          ok: true as const,
          urls: Array.from(new Set(urls)),
          modelSlug: data.generation.modelSlug || modelSlug,
          credits: data.generation.creditsCharged || cost,
        };
      }
      if (data.generation.status === "failed") {
        return {
          ok: false as const,
          error: data.generation.safeErrorMessage || "Generation failed.",
        };
      }
    }
    return { ok: false as const, error: "Still running — check Generations in a moment." };
  }

  async function runImageGeneration(opts: {
    promptText: string;
    asstId: string;
    reference?: string | null;
  }) {
    if (!curModel) {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === opts.asstId && m.role === "assistant"
            ? { ...m, status: "failed", error: "No image model is available yet.", text: undefined }
            : m,
        ),
      );
      return;
    }

    try {
      const mode = opts.reference ? "image_to_image" : "text_to_image";
      const res = await fetch("/api/generations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "image",
          prompt: opts.promptText,
          modelSlug: curModel.slug,
          aspectRatio: DEFAULT_SIZE,
          mode,
          ...(opts.reference ? { referenceImageUrls: [opts.reference] } : {}),
        }),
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
          modelSlug?: string;
          creditsCharged?: number;
          creditsReserved?: number;
        };
        error?: { message?: string };
      };

      if (!res.ok || !data.ok) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === opts.asstId && m.role === "assistant"
              ? {
                  ...m,
                  status: "failed",
                  error: data.error?.message || "We couldn’t start generation.",
                  text: undefined,
                }
              : m,
          ),
        );
        return;
      }
      if (data.unavailable) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === opts.asstId && m.role === "assistant"
              ? {
                  ...m,
                  status: "failed",
                  error: data.message || "No image model available.",
                  text: undefined,
                }
              : m,
          ),
        );
        return;
      }

      const reserved = data.generation?.creditsReserved || cost;
      setCreditBalance((c) => Math.max(0, c - reserved));

      const finishReady = (urls: string[], genId?: string | null, slug?: string | null, cr?: number) => {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === opts.asstId && m.role === "assistant"
              ? {
                  ...m,
                  status: "ready",
                  media: "image",
                  imageUrls: urls,
                  generationId: genId || null,
                  modelSlug: slug || curModel.slug,
                  credits: cr ?? reserved,
                  promptUsed: opts.promptText,
                  text: undefined,
                  sourceReference: opts.reference || null,
                }
              : m,
          ),
        );
      };

      if (data.generation?.status === "completed" && data.generation.previewUrl) {
        finishReady(
          [data.generation.previewUrl],
          data.generation.id,
          data.generation.modelSlug,
          data.generation.creditsCharged || reserved,
        );
        setAttachment(null);
        return;
      }

      const polled = await pollUntilDone(data.generation?.id || "");
      if (polled.ok) {
        finishReady(polled.urls, data.generation?.id || null, polled.modelSlug, polled.credits);
        setAttachment(null);
      } else {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === opts.asstId && m.role === "assistant"
              ? { ...m, status: "failed", error: polled.error, text: undefined }
              : m,
          ),
        );
      }
    } catch {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === opts.asstId && m.role === "assistant"
            ? {
                ...m,
                status: "failed",
                error: "Can’t reach the generation API. Try again.",
                text: undefined,
              }
            : m,
        ),
      );
    }
  }

  async function runVideoGeneration(opts: {
    promptText: string;
    asstId: string;
    reference?: string | null;
  }) {
    if (!curModel) {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === opts.asstId && m.role === "assistant"
            ? {
                ...m,
                status: "failed",
                error: "No video model is available yet.",
                text: undefined,
              }
            : m,
        ),
      );
      return;
    }

    try {
      const type = opts.reference ? "image_to_video" : "text_to_video";
      const res = await fetch("/api/generations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          prompt: opts.promptText,
          modelSlug: curModel.slug,
          aspectRatio: videoAspect,
          durationSeconds: videoSecs,
          ...(opts.reference ? { referenceImageUrls: [opts.reference] } : {}),
        }),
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
          modelSlug?: string;
          creditsCharged?: number;
          creditsReserved?: number;
        };
        error?: { message?: string };
      };

      if (!res.ok || !data.ok) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === opts.asstId && m.role === "assistant"
              ? {
                  ...m,
                  status: "failed",
                  error: data.error?.message || "We couldn’t start video generation.",
                  text: undefined,
                }
              : m,
          ),
        );
        return;
      }
      if (data.unavailable) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === opts.asstId && m.role === "assistant"
              ? {
                  ...m,
                  status: "failed",
                  error: data.message || "No video model available.",
                  text: undefined,
                }
              : m,
          ),
        );
        return;
      }

      const reserved = data.generation?.creditsReserved || cost;
      setCreditBalance((c) => Math.max(0, c - reserved));

      const finishReady = (
        urls: string[],
        genId?: string | null,
        slug?: string | null,
        cr?: number,
      ) => {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === opts.asstId && m.role === "assistant"
              ? {
                  ...m,
                  status: "ready",
                  media: "video",
                  videoUrls: urls,
                  generationId: genId || null,
                  modelSlug: slug || curModel.slug,
                  credits: cr ?? reserved,
                  promptUsed: opts.promptText,
                  text: undefined,
                  sourceReference: opts.reference || null,
                }
              : m,
          ),
        );
      };

      if (data.generation?.status === "completed" && data.generation.previewUrl) {
        finishReady(
          playableVideoUrls([data.generation.previewUrl], data.generation.id),
          data.generation.id,
          data.generation.modelSlug,
          data.generation.creditsCharged || reserved,
        );
        setAttachment(null);
        return;
      }

      // Video jobs often take 1–8 minutes.
      const genId = data.generation?.id || "";
      const polled = await pollUntilDone(genId, {
        maxTries: 160,
        intervalMs: 3000,
      });
      if (polled.ok) {
        finishReady(
          playableVideoUrls(polled.urls, genId),
          genId || null,
          polled.modelSlug,
          polled.credits,
        );
        setAttachment(null);
      } else {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === opts.asstId && m.role === "assistant"
              ? { ...m, status: "failed", error: polled.error, text: undefined }
              : m,
          ),
        );
      }
    } catch {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === opts.asstId && m.role === "assistant"
            ? {
                ...m,
                status: "failed",
                error: "Can’t reach the generation API. Try again.",
                text: undefined,
              }
            : m,
        ),
      );
    }
  }

  async function sendImage(promptText: string) {
    const userId = uid();
    const asstId = uid();
    const attPreview = attachment?.previewUrl || null;
    const reference = attachment?.publicUrl || attachment?.previewUrl || null;

    setMessages((prev) => [
      ...prev,
      {
        id: userId,
        role: "user",
        text: promptText,
        attachmentPreview: attPreview,
        media: "image",
      },
      {
        id: asstId,
        role: "assistant",
        status: "generating",
        media: "image",
        text: "Generating an image, please wait",
        modelSlug: curModel?.slug || null,
        sourceUserText: promptText,
        sourceReference: reference,
      },
    ]);

    setIdea("");
    setStatus("");
    setBusy(true);

    await runImageGeneration({
      promptText,
      asstId,
      reference,
    });

    setBusy(false);
  }

  async function sendVideo(promptText: string) {
    const userId = uid();
    const asstId = uid();
    const attPreview = attachment?.previewUrl || null;
    const reference = attachment?.publicUrl || attachment?.previewUrl || null;

    setMessages((prev) => [
      ...prev,
      {
        id: userId,
        role: "user",
        text: promptText,
        attachmentPreview: attPreview,
        media: "video",
      },
      {
        id: asstId,
        role: "assistant",
        status: "generating",
        media: "video",
        text: attachment
          ? "Animating your image into a video, please wait"
          : "Generating a video, please wait",
        modelSlug: curModel?.slug || null,
        sourceUserText: promptText,
        sourceReference: reference,
      },
    ]);

    setIdea("");
    setStatus("");
    setBusy(true);

    await runVideoGeneration({
      promptText,
      asstId,
      reference,
    });

    setBusy(false);
  }

  async function regenerate(msg: Extract<ChatMessage, { role: "assistant" }>) {
    if (busy || !msg.sourceUserText) return;
    const kind = msg.media || (msg.videoUrls?.length ? "video" : "image");
    const asstId = uid();
    setMessages((prev) => [
      ...prev,
      {
        id: asstId,
        role: "assistant",
        status: "generating",
        media: kind,
        text:
          kind === "video"
            ? "Generating a video, please wait"
            : "Generating an image, please wait",
        modelSlug: curModel?.slug || msg.modelSlug || null,
        sourceUserText: msg.sourceUserText,
        sourceReference: msg.sourceReference || null,
      },
    ]);
    setBusy(true);
    if (kind === "video") {
      await runVideoGeneration({
        promptText: msg.sourceUserText,
        asstId,
        reference: msg.sourceReference || null,
      });
    } else {
      await runImageGeneration({
        promptText: msg.sourceUserText,
        asstId,
        reference: msg.sourceReference || attachment?.publicUrl || attachment?.previewUrl || null,
      });
    }
    setBusy(false);
  }

  async function send() {
    if (activeMedia === "video") {
      const promptText =
        idea.trim() ||
        (attachment
          ? "Animate this product still into a short UGC-style video ad."
          : "");
      if (!promptText) return;
      await sendVideo(promptText);
      return;
    }

    const promptText =
      idea.trim() || (attachment ? "Edit this product photo for an ad still." : "");
    if (!promptText && !attachment) return;
    await sendImage(promptText);
  }

  return (
    <div className={cn("vx-root", messages.length > 0 && "is-chat")}>
      <div className="vx-stage">
        <div className="vx-thread" ref={threadRef}>
          <div className="vx-thread-inner">
            {messages.length === 0 ? (
              <div className="vx-idle">
                <h1>What ad are we making?</h1>
                <p>Describe the shot. A verified model generates in this workspace.</p>
              </div>
            ) : (
              messages.map((msg) =>
                msg.role === "user" ? (
                  <div key={msg.id} className="vx-row is-user">
                    <div className="vx-bubble">
                      {msg.attachmentPreview ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img className="vx-bubble-att" src={msg.attachmentPreview} alt="" />
                      ) : null}
                      <p>{msg.text}</p>
                    </div>
                  </div>
                ) : (
                  <div key={msg.id} className="vx-row is-asst">
                    <div className="vx-avatar" aria-hidden>
                      S
                    </div>
                    <div className="vx-asst">
                      {msg.status === "generating" ? (
                        <div className="vx-wait">
                          <Loader2 className="size-4 animate-spin" />
                          <span>
                            {msg.text ||
                              (msg.media === "video"
                                ? "Generating a video, please wait"
                                : "Generating an image, please wait")}
                          </span>
                        </div>
                      ) : null}

                      {msg.status === "failed" ? (
                        <p className="vx-err">{msg.error || "Something went wrong."}</p>
                      ) : null}

                      {msg.promptUsed && msg.status === "ready" ? (
                        <div className="vx-prompt-card">
                          <p>{msg.promptUsed}</p>
                          <div className="vx-actions">
                            <button
                              type="button"
                              className={feedback[msg.id] === "up" ? "is-on" : ""}
                              aria-label="Thumbs up"
                              onClick={() =>
                                setFeedback((f) => ({
                                  ...f,
                                  [msg.id]: f[msg.id] === "up" ? undefined : "up",
                                }))
                              }
                            >
                              <ThumbsUp className="size-3.5" />
                            </button>
                            <button
                              type="button"
                              className={feedback[msg.id] === "down" ? "is-on" : ""}
                              aria-label="Thumbs down"
                              onClick={() =>
                                setFeedback((f) => ({
                                  ...f,
                                  [msg.id]: f[msg.id] === "down" ? undefined : "down",
                                }))
                              }
                            >
                              <ThumbsDown className="size-3.5" />
                            </button>
                            <button
                              type="button"
                              aria-label="Regenerate"
                              disabled={busy}
                              onClick={() => void regenerate(msg)}
                            >
                              <RefreshCw className="size-3.5" />
                            </button>
                            {(msg.videoUrls?.[0] || msg.imageUrls?.[0]) ? (
                              <a
                                href={msg.videoUrls?.[0] || msg.imageUrls?.[0]}
                                download
                                target="_blank"
                                rel="noreferrer"
                                aria-label="Download"
                              >
                                <Download className="size-3.5" />
                              </a>
                            ) : null}
                          </div>
                        </div>
                      ) : null}

                      {msg.status === "ready" && msg.videoUrls?.length ? (
                        <div className="vx-gallery is-one">
                          {msg.videoUrls.map((url, i) => (
                            <figure key={`${msg.id}-v-${i}`} className="vx-card is-video">
                              <video
                                key={url}
                                src={url}
                                controls
                                playsInline
                                preload="metadata"
                              >
                                <a href={url} target="_blank" rel="noreferrer">
                                  Download video
                                </a>
                              </video>
                            </figure>
                          ))}
                        </div>
                      ) : null}

                      {msg.status === "ready" && msg.imageUrls?.length ? (
                        <div
                          className={cn(
                            "vx-gallery",
                            msg.imageUrls.length === 1 && "is-one",
                            msg.imageUrls.length > 1 && "is-fan",
                          )}
                        >
                          {msg.imageUrls.map((url, i) => (
                            <figure key={`${msg.id}-${i}`} className="vx-card">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img src={url} alt={`Generated ${i + 1}`} />
                            </figure>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  </div>
                ),
              )
            )}
          </div>
        </div>

        <div className="vx-dock">
          <div className="vx-composer">
            <form
              className="vx-box"
              onSubmit={(e) => {
                e.preventDefault();
                if (canSend) void send();
              }}
            >
              {attachment ? (
                <div className="vx-attach-row">
                  <div className="vx-thumb" title={attachment.name}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={attachment.previewUrl} alt="" />
                    <button
                      type="button"
                      className="vx-thumb-x"
                      aria-label="Remove image"
                      onClick={() => setAttachment(null)}
                    >
                      <X className="size-3" strokeWidth={2.6} />
                    </button>
                  </div>
                </div>
              ) : null}

              <div className="vx-field">
                <textarea
                  rows={2}
                  maxLength={4000}
                  value={idea}
                  onChange={(e) => setIdea(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      if (canSend) void send();
                    }
                  }}
                  placeholder={
                    modeChip === "video" || activeMedia === "video"
                      ? attachment
                        ? "Describe the motion for this image"
                        : "Describe your video"
                      : modeChip === "image" || attachment
                        ? "Describe your image"
                        : "Describe what needs to be created"
                  }
                  disabled={busy}
                  aria-label="Describe what needs to be created"
                />
              </div>

              <div className="vx-bar">
                <div className="vx-bar-l">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button type="button" className="vx-icon" aria-label="Add">
                        <Plus className="size-4" strokeWidth={2.4} />
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start" side="top" className="vx-menu w-56">
                      <DropdownMenuItem
                        className="vx-menu-item"
                        onSelect={() => fileRef.current?.click()}
                      >
                        <Upload className="size-4" />
                        Upload
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        className="vx-menu-item"
                        onSelect={() => {
                          setMedia("image");
                          setModeChip("image");
                          setStatus("");
                          setModelSlug(imageModels[0]?.slug || null);
                        }}
                      >
                        <ImageIcon className="size-4" />
                        Image
                      </DropdownMenuItem>
                      <DropdownMenuSeparator className="vx-menu-sep" />
                      <DropdownMenuItem
                        className="vx-menu-item"
                        onSelect={() => {
                          setMedia("video");
                          setModeChip("video");
                          setStatus(
                            videoModels.length
                              ? ""
                              : "No video models synced yet — open Motion Control.",
                          );
                          setModelSlug(videoModels[0]?.slug || null);
                        }}
                      >
                        <Clapperboard className="size-4" />
                        Video
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>

                  {!attachment && modeChip ? (
                    <button
                      type="button"
                      className="vx-mode-pill"
                      onClick={() => {
                        setModeChip(null);
                        setMedia("image");
                        setStatus("");
                      }}
                      aria-label={`Clear ${modeChip === "image" ? "Images" : "Video"}`}
                    >
                      {modeChip === "image" ? (
                        <ImageIcon className="size-3.5" />
                      ) : (
                        <Clapperboard className="size-3.5" />
                      )}
                      <span>{modeChip === "image" ? "Images" : "Video"}</span>
                      <X className="size-3.5 vx-mode-x" strokeWidth={2.4} />
                    </button>
                  ) : null}

                  {activeMedia === "video" ? (
                    <>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button type="button" className="vx-model-trigger" aria-label="Duration">
                            <span>{videoSecs}s</span>
                            <ChevronDown className="size-3.5 opacity-60" />
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="start" side="top" className="vx-menu w-36">
                          <DropdownMenuLabel className="vx-menu-label">Duration</DropdownMenuLabel>
                          {videoDurations.map((secs) => (
                            <DropdownMenuItem
                              key={secs}
                              className={cn(
                                "vx-menu-item",
                                secs === videoSecs && "is-active",
                              )}
                              onSelect={() => setVideoSecs(secs)}
                            >
                              {secs}s
                              {secs === videoSecs ? <Check className="size-4 ml-auto" /> : null}
                            </DropdownMenuItem>
                          ))}
                        </DropdownMenuContent>
                      </DropdownMenu>

                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button type="button" className="vx-model-trigger" aria-label="Aspect">
                            <span>{videoAspect}</span>
                            <ChevronDown className="size-3.5 opacity-60" />
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="start" side="top" className="vx-menu w-36">
                          <DropdownMenuLabel className="vx-menu-label">Aspect</DropdownMenuLabel>
                          {videoAspects.map((ratio) => (
                            <DropdownMenuItem
                              key={ratio}
                              className={cn(
                                "vx-menu-item",
                                ratio === videoAspect && "is-active",
                              )}
                              onSelect={() => setVideoAspect(ratio)}
                            >
                              {ratio}
                              {ratio === videoAspect ? (
                                <Check className="size-4 ml-auto" />
                              ) : null}
                            </DropdownMenuItem>
                          ))}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </>
                  ) : null}

                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button
                        type="button"
                        className="vx-model-trigger"
                        aria-label="Choose model"
                      >
                        <Sparkles className="size-3.5" />
                        <span>
                          {curModel
                            ? activeMedia === "video"
                              ? friendlyVideoModelName(curModel.slug, curModel.displayName)
                              : friendlyImageModelName(curModel.slug, curModel.displayName)
                            : "Model"}
                        </span>
                        <ChevronDown className="size-3.5 opacity-60" />
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start" side="top" className="vx-menu w-[280px]">
                      <DropdownMenuLabel className="vx-menu-label">
                        {activeMedia === "video" ? "Video models" : "Image models"}
                      </DropdownMenuLabel>
                      {models.length === 0 ? (
                        <div className="px-2.5 py-2 text-[13px] text-white/50">
                          {activeMedia === "video"
                            ? "No video models synced yet."
                            : "No image models synced yet."}
                        </div>
                      ) : (
                        models.map((m) => {
                          const active = m.slug === modelSlug;
                          const credits =
                            activeMedia === "video"
                              ? estimateVideoCredits(videoSecs, m.slug)
                              : estimateImageCredits(m.slug);
                          const label =
                            activeMedia === "video"
                              ? friendlyVideoModelName(m.slug, m.displayName)
                              : friendlyImageModelName(m.slug, m.displayName);
                          const hint =
                            activeMedia === "video"
                              ? friendlyVideoModelHint(m.slug)
                              : friendlyImageModelHint(m.slug);
                          return (
                            <DropdownMenuItem
                              key={m.id}
                              className={cn("vx-menu-item vx-model-item", active && "is-active")}
                              onSelect={() => {
                                setModelSlug(m.slug);
                                setMedia(activeMedia);
                                setModeChip(activeMedia);
                                if (activeMedia === "video") {
                                  const durs = pickVideoDurations(m.durationsSeconds);
                                  setVideoSecs(
                                    durs.includes(DEFAULT_VIDEO_SECS)
                                      ? DEFAULT_VIDEO_SECS
                                      : durs[0],
                                  );
                                  if (m.aspectRatios?.includes(DEFAULT_VIDEO_ASPECT)) {
                                    setVideoAspect(DEFAULT_VIDEO_ASPECT);
                                  } else if (m.aspectRatios?.[0]) {
                                    setVideoAspect(m.aspectRatios[0]);
                                  }
                                }
                              }}
                            >
                              <span className="vx-model-ico" aria-hidden>
                                {activeMedia === "video" ? (
                                  <Clapperboard className="size-4" />
                                ) : (
                                  <ImageIcon className="size-4" />
                                )}
                              </span>
                              <span className="vx-model-copy">
                                <b>{label}</b>
                                <small>{hint}</small>
                              </span>
                              <span className="vx-model-badge">
                                <Zap className="size-3" />
                                {credits}
                              </span>
                              {active ? <Check className="size-4 shrink-0" /> : null}
                            </DropdownMenuItem>
                          );
                        })
                      )}
                      <DropdownMenuSeparator className="vx-menu-sep" />
                      <DropdownMenuItem className="vx-menu-item" asChild>
                        <Link href="/studio/usage">
                          <CreditCard className="size-4" />
                          Credits & usage
                        </Link>
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>

                <div className="vx-bar-r">
                  <button type="button" className="vx-icon" aria-label="Speak" title="Speak">
                    <Mic className="size-4" />
                  </button>
                  <button
                    type="submit"
                    className={cn("vx-send", canSend && "is-on")}
                    aria-label="Generate"
                    disabled={!canSend}
                  >
                    <ArrowUp className="size-4" strokeWidth={2.4} />
                  </button>
                </div>
              </div>
            </form>

            <p className="vx-foot">
              SHALMAD may produce imperfect results. Follow safety rules and your brand guidelines.
            </p>

            {status ? <p className="vx-status">{status}</p> : null}
            {shortCredits ? (
              <p className="vx-status is-err">
                Need {cost} credits · {creditBalance.toLocaleString()} left.{" "}
                <Link href="/studio/usage">Top up</Link>
              </p>
            ) : null}

            <input
              ref={fileRef}
              type="file"
              accept={ACCEPT}
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void uploadReference(file);
                e.target.value = "";
              }}
            />
          </div>
        </div>
      </div>

      <Dialog open={assetOpen} onOpenChange={setAssetOpen}>
        <DialogContent className="vx-dialog border-white/10 bg-[#17171a] text-[#f5f5f6] shadow-2xl sm:max-w-[440px] [&>button]:text-white/50 [&>button:hover]:bg-white/10 [&>button:hover]:text-white">
          <DialogHeader>
            <DialogTitle className="text-[#f5f5f6]">Image from Assets</DialogTitle>
            <DialogDescription className="text-white/50">
              Pick a reference image for this generation.
            </DialogDescription>
          </DialogHeader>
          {assets.length === 0 ? (
            <p className="vx-muted">No images in Assets yet. Use Upload instead.</p>
          ) : (
            <div className="vx-assets">
              {assets.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  className="vx-asset"
                  onClick={() => {
                    if (!a.publicUrl) return;
                    setAttachment({
                      name: a.originalFilename?.replace(/\.[^.]+$/, "") || "Asset",
                      previewUrl: a.publicUrl,
                      publicUrl: a.publicUrl,
                      source: "asset",
                    });
                    if (activeMedia !== "video") {
                      setMedia("image");
                      setModeChip("image");
                    }
                    setAssetOpen(false);
                  }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={a.publicUrl || ""} alt="" />
                  <span>{a.originalFilename || "Image"}</span>
                </button>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
