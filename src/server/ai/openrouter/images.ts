import "server-only";

import type { ImageGenerationInput, ImageGenerationResult } from "@/server/ai/provider";
import { openRouterFetch } from "@/server/ai/openrouter/client";
import { AppError } from "@/server/errors/app-error";

export async function openRouterGenerateImage(
  input: ImageGenerationInput,
): Promise<ImageGenerationResult> {
  const body: Record<string, unknown> = {
    model: input.model,
    prompt: input.prompt,
    response_format: "url",
    n: 1,
  };

  if (input.aspectRatio) body.aspect_ratio = input.aspectRatio;
  if (input.resolution) body.resolution = input.resolution;
  if (input.quality) body.quality = input.quality;
  if (input.outputFormat) body.output_format = input.outputFormat;

  if (input.referenceImageUrls?.length) {
    body.input_references = input.referenceImageUrls.map((url) => ({
      type: "image_url",
      image_url: { url },
    }));
  }

  const response = await openRouterFetch("/images", {
    method: "POST",
    body: JSON.stringify(body),
  });

  const data = (await response.json()) as {
    data?: Array<{ url?: string; b64_json?: string; media_type?: string }>;
    model?: string;
  };

  const images = (data.data ?? [])
    .map((item) => ({
      url: item.url,
      b64: item.b64_json,
      mediaType: item.media_type,
    }))
    .filter((item) => item.url || item.b64);

  if (images.length === 0) {
    throw new AppError({
      category: "dependency",
      code: "openrouter_empty_image",
      publicMessage: "The AI service is temporarily unavailable. Please try again later.",
    });
  }

  return { images, model: data.model || input.model };
}
