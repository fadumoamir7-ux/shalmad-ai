import "server-only";

import type { VideoGenerationInput, VideoJob } from "@/server/ai/provider";
import {
  openRouterFetch,
  openRouterFetchWithInFlightRetry,
} from "@/server/ai/openrouter/client";
import { AppError } from "@/server/errors/app-error";

function mapStatus(status: string | undefined): VideoJob["status"] {
  switch ((status ?? "").toLowerCase()) {
    case "completed":
    case "complete":
    case "succeeded":
    case "success":
      return "completed";
    case "failed":
    case "error":
      return "failed";
    case "cancelled":
    case "canceled":
      return "cancelled";
    case "expired":
      return "expired";
    case "queued":
    case "pending":
      return "queued";
    default:
      return "running";
  }
}

export async function openRouterSubmitVideo(input: VideoGenerationInput): Promise<VideoJob> {
  const body: Record<string, unknown> = {
    model: input.model,
    prompt: input.prompt,
    // Avoid provider copyright audio failures on product/UGC clips.
    generate_audio: false,
  };
  if (input.aspectRatio) body.aspect_ratio = input.aspectRatio;
  if (input.duration != null && input.duration > 0) body.duration = input.duration;
  if (input.resolution) body.resolution = input.resolution;
  if (input.frameImages?.length) {
    body.frame_images = input.frameImages.map((frame) => ({
      type: "image_url",
      image_url: { url: frame.url },
      frame_type: frame.frameType,
    }));
  }
  if (input.inputReferences?.length) {
    body.input_references = input.inputReferences;
  }

  // OpenRouter holds estimated video cost against a small in-flight budget.
  // Recent jobs can block new submits briefly — retry using Retry-After.
  const response = await openRouterFetchWithInFlightRetry(
    "/videos",
    {
      method: "POST",
      body: JSON.stringify(body),
    },
    { maxAttempts: 5 },
  );

  const data = (await response.json()) as {
    id?: string;
    status?: string;
    polling_url?: string;
  };

  if (!data.id) {
    throw new AppError({
      category: "dependency",
      code: "openrouter_video_submit_failed",
      publicMessage: "The AI service is temporarily unavailable. Please try again later.",
    });
  }

  return {
    id: data.id,
    status: mapStatus(data.status),
    pollingUrl: data.polling_url,
  };
}

export async function openRouterGetVideoJob(jobIdOrPollingUrl: string): Promise<VideoJob> {
  const path = jobIdOrPollingUrl.startsWith("http")
    ? jobIdOrPollingUrl
    : `/videos/${encodeURIComponent(jobIdOrPollingUrl)}`;

  const { getEnv } = await import("@/server/env");
  const apiKey = getEnv().OPENROUTER_API_KEY;
  const response = path.startsWith("http")
    ? await fetch(path, {
        headers: {
          Authorization: `Bearer ${apiKey ?? ""}`,
        },
      })
    : await openRouterFetch(path);

  if (!response.ok) {
    throw new AppError({
      category: "dependency",
      code: "openrouter_video_poll_failed",
      publicMessage: "The AI service is temporarily unavailable. Please try again later.",
    });
  }

  const data = (await response.json()) as {
    id?: string;
    status?: string;
    polling_url?: string;
    unsigned_urls?: string[];
    urls?: string[];
    error?: string | { message?: string };
  };

  const rawError =
    typeof data.error === "string"
      ? data.error
      : data.error?.message
        ? data.error.message
        : undefined;

  let errorMessage: string | undefined;
  if (rawError) {
    const lower = rawError.toLowerCase();
    if (lower.includes("copyright")) {
      errorMessage =
        "Video failed due to provider copyright audio rules. Try a different prompt or model.";
    } else if (lower.includes("credit")) {
      errorMessage = "The AI provider is out of credits. Add funds in OpenRouter, then retry.";
    } else {
      errorMessage = "Generation failed. Try again with a shorter clip or different prompt.";
    }
  }

  return {
    id: data.id ?? jobIdOrPollingUrl,
    status: mapStatus(data.status),
    pollingUrl: data.polling_url,
    unsignedUrls: data.unsigned_urls,
    signedUrls: data.urls,
    errorMessage,
  };
}
