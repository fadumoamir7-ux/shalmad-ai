import "server-only";

import { openRouterChat } from "@/server/ai/openrouter/chat";
import { openRouterGenerateImage } from "@/server/ai/openrouter/images";
import { openRouterSubmitVideo, openRouterGetVideoJob } from "@/server/ai/openrouter/videos";
import { isOpenRouterConfigured } from "@/server/ai/openrouter/client";
import { connectMongo } from "@/server/db/mongoose";
import { GenerationModel } from "@/server/db/models/generation";
import { AppError } from "@/server/errors/app-error";
import { refundCreditsOnce } from "@/server/credits/wallet";
import {
  persistBytesToR2,
  persistRemoteFileToR2,
  publicUrlForKey,
} from "@/server/storage/persist-remote";
import { isR2Configured } from "@/server/storage/r2";

async function finalizeVideoOutput(
  generation: InstanceType<typeof GenerationModel>,
  ownerId: string,
  opts?: { unsignedUrls?: string[]; signedUrls?: string[] },
) {
  const unsignedUrl = opts?.unsignedUrls?.[0] || null;
  const signedUrl = opts?.signedUrls?.[0] || null;
  const generationId = String(generation._id);
  // Same-origin proxy works in <video> — unsigned OpenRouter content URLs need a Bearer key.
  const proxyUrl = `/api/generations/${generationId}/video`;
  let storedUrl: string | null = null;

  const downloadUrl = unsignedUrl || signedUrl;
  if (downloadUrl) {
    try {
      if (isR2Configured()) {
        const { getEnv } = await import("@/server/env");
        const apiKey = getEnv().OPENROUTER_API_KEY;
        const needsAuth =
          Boolean(unsignedUrl) &&
          /openrouter\.ai\/api\/v1\/videos\/.+\/content/i.test(downloadUrl);

        const { AssetModel } = await import("@/server/db/models/asset");
        const saved = await persistRemoteFileToR2({
          userId: ownerId,
          sourceUrl: downloadUrl,
          kind: "video",
          mimeType: "video/mp4",
          headers: needsAuth && apiKey ? { Authorization: `Bearer ${apiKey}` } : undefined,
        });
        const asset = await AssetModel.create({
          ownerId,
          kind: "video",
          r2Key: saved.key,
          mimeType: "video/mp4",
          sizeBytes: saved.sizeBytes,
          originalFilename: `generation-${generationId}.mp4`,
        });
        generation.outputAssetIds = [asset._id];
        storedUrl = publicUrlForKey(saved.key);
      }
    } catch {
      // Fall through to signed URL or authenticated proxy.
    }
  }

  const playableUrl = storedUrl || signedUrl || proxyUrl;

  generation.status = "completed";
  generation.creditsCharged = generation.creditsReserved;
  generation.inputs = {
    ...(generation.inputs as object),
    unsignedUrls: opts?.unsignedUrls,
    signedUrls: opts?.signedUrls,
    outputUrls: [playableUrl],
    previewUrl: playableUrl,
  };
  if (!storedUrl && !signedUrl && unsignedUrl) {
    generation.safeErrorMessage = null;
  }
  await generation.save();
}

async function persistGeneratedImage(input: {
  ownerId: string;
  generationId: string;
  url?: string;
  b64?: string;
  mediaType?: string;
}) {
  const mimeType = input.mediaType || "image/png";
  const { AssetModel } = await import("@/server/db/models/asset");

  if (!isR2Configured()) {
    return {
      assetId: null as string | null,
      publicUrl: input.url || null,
      providerUrl: input.url || null,
    };
  }

  let saved: { key: string; sizeBytes: number };
  if (input.url) {
    saved = await persistRemoteFileToR2({
      userId: input.ownerId,
      sourceUrl: input.url,
      kind: "image",
      mimeType,
    });
  } else if (input.b64) {
    saved = await persistBytesToR2({
      userId: input.ownerId,
      bytes: Buffer.from(input.b64, "base64"),
      kind: "image",
      mimeType,
    });
  } else {
    return { assetId: null as string | null, publicUrl: null, providerUrl: null };
  }

  const asset = await AssetModel.create({
    ownerId: input.ownerId,
    kind: "image",
    r2Key: saved.key,
    mimeType,
    sizeBytes: saved.sizeBytes,
    originalFilename: `generation-${input.generationId}.png`,
  });

  return {
    assetId: String(asset._id),
    publicUrl: publicUrlForKey(saved.key),
    providerUrl: input.url || null,
  };
}

export async function executeGeneration(generationId: string, ownerId: string) {
  await connectMongo();

  const generation = await GenerationModel.findOne({
    _id: generationId,
    ownerId,
    deletedAt: null,
  });

  if (!generation) {
    throw new AppError({ category: "not_found", code: "generation_not_found" });
  }

  if (!isOpenRouterConfigured()) {
    generation.status = "failed";
    generation.errorCode = "openrouter_unconfigured";
    generation.safeErrorMessage = "The AI service is not configured yet.";
    await generation.save();
    return generation;
  }

  const { findUsableModelBySlug } = await import("@/server/ai/capabilities");
  const model = await findUsableModelBySlug(generation.modelSlug);

  if (!model) {
    generation.status = "failed";
    generation.errorCode = "model_unavailable";
    generation.safeErrorMessage = "No AI models are currently available for this job.";
    await generation.save();
    return generation;
  }

  generation.status = "running";
  await generation.save();

  try {
    const inputs = generation.inputs as {
      prompt?: string;
      aspectRatio?: string;
      durationSeconds?: number;
      resolution?: string;
      quality?: "auto" | "low" | "medium" | "high";
      referenceImageUrls?: string[];
      mode?: string;
    };
    const prompt = String(inputs?.prompt ?? "");

    if (generation.type === "chat" || generation.type === "director") {
      const result = await openRouterChat({
        model: model.slug,
        messages: [
          {
            role: "system",
            content:
              generation.type === "director"
                ? "You are SHALMAD Director. Return practical UGC direction."
                : "You are SHALMAD AI studio chat.",
          },
          { role: "user", content: prompt },
        ],
      });
      generation.status = "completed";
      generation.inputs = { ...(generation.inputs as object), resultText: result.text };
      await generation.save();
      return generation;
    }

    if (generation.type === "image") {
      if (!model.outputTypes?.includes("image") && model.modality !== "image") {
        throw new AppError({
          category: "unavailable",
          code: "image_unsupported",
          publicMessage: "This feature is not available right now.",
        });
      }

      const refs = Array.isArray(inputs.referenceImageUrls)
        ? inputs.referenceImageUrls.filter((u) => typeof u === "string" && u.length > 8).slice(0, 8)
        : [];

      if ((inputs.mode === "image_to_image" || refs.length > 0) && refs.length === 0) {
        throw new AppError({
          category: "validation",
          code: "reference_required",
          publicMessage: "Upload a reference image for image-to-image.",
        });
      }

      const result = await openRouterGenerateImage({
        model: model.slug,
        prompt,
        aspectRatio: inputs.aspectRatio,
        resolution: inputs.resolution,
        quality: inputs.quality,
        referenceImageUrls: refs.length ? refs : undefined,
      });

      const first = result.images[0];
      const providerPreview =
        first?.url ||
        (first?.b64 ? `data:${first.mediaType || "image/png"};base64,${first.b64}` : null);

      let persisted: {
        assetId: string | null;
        publicUrl: string | null;
        providerUrl: string | null;
      } = {
        assetId: null,
        publicUrl: null,
        providerUrl: first?.url || null,
      };

      try {
        persisted = await persistGeneratedImage({
          ownerId,
          generationId: String(generation._id),
          url: first?.url,
          b64: first?.b64,
          mediaType: first?.mediaType,
        });
      } catch {
        // Keep provider URL so the chat can still show the image if R2 fails.
        persisted = {
          assetId: null,
          publicUrl: null,
          providerUrl: first?.url || null,
        };
      }

      const outputUrls = result.images
        .map((img) => img.url)
        .filter((url): url is string => Boolean(url));

      generation.status = "completed";
      generation.creditsCharged = generation.creditsReserved;
      generation.inputs = {
        ...(generation.inputs as object),
        result,
        outputUrls,
        previewUrl: persisted.publicUrl || providerPreview,
      };
      if (persisted.assetId) {
        const { Types } = await import("mongoose");
        generation.outputAssetIds = [new Types.ObjectId(persisted.assetId)];
      } else if (!persisted.publicUrl && first?.url) {
        generation.safeErrorMessage =
          "Image is ready from the provider. Configure R2 to keep a private copy in Assets.";
      }
      await generation.save();
      return generation;
    }

    // Video family
    if (generation.type === "motion_control" && !model.supportsMotionControl) {
      throw new AppError({
        category: "unavailable",
        code: "motion_unsupported",
        publicMessage: "This feature is not available right now.",
      });
    }

    const refs = Array.isArray(inputs.referenceImageUrls)
      ? inputs.referenceImageUrls.filter((u) => typeof u === "string" && u.length > 8).slice(0, 8)
      : [];

    if (generation.type === "image_to_video" && refs.length === 0) {
      throw new AppError({
        category: "validation",
        code: "reference_required",
        publicMessage: "Upload a starting image for image-to-video.",
      });
    }

    const job = await openRouterSubmitVideo({
      model: model.slug,
      prompt,
      aspectRatio: inputs.aspectRatio,
      duration: inputs.durationSeconds,
      resolution: inputs.resolution,
      ...(refs[0]
        ? {
            frameImages: [{ url: refs[0], frameType: "first_frame" as const }],
          }
        : {}),
    });
    generation.providerJobId = job.id;
    generation.pollingUrl = job.pollingUrl;
    generation.status = job.status === "completed" ? "completed" : "running";
    await generation.save();

    if (job.status === "completed") {
      await finalizeVideoOutput(generation, ownerId, {
        unsignedUrls: job.unsignedUrls,
        signedUrls: job.signedUrls,
      });
    }

    return generation;
  } catch (error) {
    generation.status = "failed";
    generation.errorCode =
      error instanceof AppError ? error.code : "provider_failed";
    generation.safeErrorMessage =
      error instanceof AppError
        ? error.publicMessage
        : "The AI service is temporarily unavailable. Please try again later.";
    await generation.save();

    if (generation.creditsReserved > 0 && !generation.refunded) {
      await refundCreditsOnce({
        userId: ownerId,
        amount: generation.creditsReserved,
        refType: "generation",
        refId: String(generation._id),
        idempotencyKey: `refund:${String(generation._id)}`,
      });
      generation.refunded = true;
      await generation.save();
    }

    if (error instanceof AppError) throw error;
    throw new AppError({
      category: "dependency",
      code: "provider_failed",
      cause: error,
    });
  }
}

export async function pollGeneration(generationId: string, ownerId: string) {
  await connectMongo();
  const generation = await GenerationModel.findOne({
    _id: generationId,
    ownerId,
    deletedAt: null,
  });
  if (!generation) {
    throw new AppError({ category: "not_found", code: "generation_not_found" });
  }

  if (!generation.providerJobId && !generation.pollingUrl) {
    return generation;
  }

  const job = await openRouterGetVideoJob(generation.pollingUrl || generation.providerJobId!);
  if (job.status === "completed") {
    await finalizeVideoOutput(generation, ownerId, {
      unsignedUrls: job.unsignedUrls,
      signedUrls: job.signedUrls,
    });
    return generation;
  }

  if (job.status === "failed" || job.status === "cancelled" || job.status === "expired") {
    generation.status = "failed";
    generation.safeErrorMessage = job.errorMessage || "Generation failed.";
    if (generation.creditsReserved > 0 && !generation.refunded) {
      await refundCreditsOnce({
        userId: ownerId,
        amount: generation.creditsReserved,
        refType: "generation",
        refId: String(generation._id),
        idempotencyKey: `refund:${String(generation._id)}`,
      });
      generation.refunded = true;
    }
  } else {
    generation.status = job.status === "queued" ? "queued" : "running";
  }
  await generation.save();
  return generation;
}
