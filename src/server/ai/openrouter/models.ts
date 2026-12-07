import "server-only";

import type { ModelCapability } from "@/server/ai/provider";
import { openRouterFetch } from "@/server/ai/openrouter/client";

type LooseModel = Record<string, unknown>;

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string");
}

function asNumberArray(value: unknown): number[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is number => typeof item === "number");
}

function mapVideoModel(raw: LooseModel): ModelCapability {
  const slug = String(raw.id ?? raw.slug ?? "");
  const supportedFrameImages = asStringArray(raw.supported_frame_images);
  const inputModalities = asStringArray(raw.input_modalities);
  const supportsVideoRef =
    inputModalities.includes("video") ||
    Boolean(raw.supports_input_references) ||
    /motion/i.test(slug);

  return {
    slug,
    displayName: String(raw.name ?? slug),
    provider: String(raw.owned_by ?? raw.provider ?? "openrouter"),
    modality: "video",
    enabled: true,
    available: true,
    inputTypes: [
      "text",
      ...(supportedFrameImages.length || inputModalities.includes("image") ? (["image"] as const) : []),
      ...(supportsVideoRef ? (["video"] as const) : []),
    ],
    outputTypes: ["video"],
    aspectRatios: asStringArray(raw.supported_aspect_ratios),
    // Drop provider sentinel (-1 = auto) and keep practical clip lengths only.
    durationsSeconds: asNumberArray(raw.supported_durations).filter(
      (n) => Number.isFinite(n) && n >= 3 && n <= 15,
    ),
    resolutions: asStringArray(raw.supported_resolutions),
    audioSupported: Boolean(raw.supports_audio ?? raw.audio),
    supportsMotionControl: supportsVideoRef,
  };
}

function mapImageModel(raw: LooseModel): ModelCapability {
  const slug = String(raw.id ?? raw.slug ?? "");
  const aspectRatios = asStringArray(raw.supported_aspect_ratios);
  const resolutions = asStringArray(raw.supported_resolutions);
  return {
    slug,
    displayName: String(raw.name ?? slug),
    provider: String(raw.owned_by ?? raw.provider ?? "openrouter"),
    modality: "image",
    enabled: true,
    available: true,
    inputTypes: ["text", "image"],
    outputTypes: ["image"],
    aspectRatios: aspectRatios.length
      ? aspectRatios
      : ["1:1", "4:5", "9:16", "16:9", "3:2", "2:3", "4:3", "3:4"],
    durationsSeconds: [],
    resolutions: resolutions.length
      ? resolutions
      : /gemini-3-pro-image|nano-banana/i.test(slug)
        ? ["1K", "2K", "4K"]
        : [],
    audioSupported: false,
    supportsMotionControl: false,
  };
}

export async function listOpenRouterVideoModels(): Promise<ModelCapability[]> {
  const response = await openRouterFetch("/videos/models");
  const data = (await response.json()) as { data?: LooseModel[]; models?: LooseModel[] };
  const list = data.data ?? data.models ?? [];
  return list.map(mapVideoModel).filter((model) => model.slug);
}

export async function listOpenRouterImageModels(): Promise<ModelCapability[]> {
  try {
    const response = await openRouterFetch("/images/models");
    const data = (await response.json()) as { data?: LooseModel[]; models?: LooseModel[] };
    const list = data.data ?? data.models ?? [];
    return list.map(mapImageModel).filter((model) => model.slug);
  } catch {
    // Endpoint may vary by account/plan — callers should treat empty as unavailable.
    return [];
  }
}

export async function listOpenRouterChatModels(): Promise<ModelCapability[]> {
  const response = await openRouterFetch("/models");
  const data = (await response.json()) as { data?: LooseModel[] };
  return (data.data ?? [])
    .map((raw) => {
      const slug = String(raw.id ?? "");
      return {
        slug,
        displayName: String(raw.name ?? slug),
        provider: String(raw.owned_by ?? "openrouter"),
        modality: "chat" as const,
        enabled: true,
        available: true,
        inputTypes: ["text"] as Array<"text" | "image" | "video">,
        outputTypes: ["text"] as Array<"text" | "image" | "video">,
        aspectRatios: [],
        durationsSeconds: [],
        resolutions: [],
        audioSupported: false,
        supportsMotionControl: false,
      };
    })
    .filter((model) => model.slug);
}
