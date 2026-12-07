export const instant = false;

import { NextRequest, NextResponse } from "next/server";

import { requireUser } from "@/server/auth/session";
import { connectMongo } from "@/server/db/mongoose";
import { GenerationModel } from "@/server/db/models/generation";
import { pollGeneration } from "@/server/generations/runner";
import { AppError } from "@/server/errors/app-error";
import { toErrorResponse } from "@/server/errors/to-response";
import { createRequestId } from "@/server/logging";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, { params }: Params) {
  const requestId = createRequestId();
  try {
    const user = await requireUser();
    const { id } = await params;
    await connectMongo();

    let generation = await GenerationModel.findOne({
      _id: id,
      ownerId: user.id,
      deletedAt: null,
    }).lean();

    if (!generation) {
      throw new AppError({ category: "not_found", code: "generation_not_found" });
    }

    if (generation.status === "running" || generation.status === "queued") {
      const polled = await pollGeneration(id, user.id);
      generation = polled.toObject();
    }

    const inputs = (generation.inputs || {}) as {
      prompt?: string;
      resultText?: string;
      unsignedUrls?: string[];
      signedUrls?: string[];
      previewUrl?: string;
      outputUrls?: string[];
      result?: { images?: Array<{ url?: string; b64?: string }> };
      mode?: string;
      aspectRatio?: string;
    };

    const generationId = String(generation._id);
    const isAuthOnlyVideoUrl = (url: string) =>
      /openrouter\.ai\/api\/v1\/videos\/.+\/content/i.test(url);
    const proxyVideoUrl = `/api/generations/${generationId}/video`;

    const rawPreview =
      inputs.previewUrl ||
      inputs.signedUrls?.[0] ||
      inputs.outputUrls?.[0] ||
      inputs.result?.images?.[0]?.url ||
      (inputs.result?.images?.[0]?.b64
        ? `data:image/png;base64,${inputs.result.images[0].b64}`
        : null) ||
      inputs.unsignedUrls?.[0] ||
      null;

    // Browser <video> cannot send OpenRouter Bearer auth — rewrite to our proxy.
    const previewUrl =
      rawPreview && isAuthOnlyVideoUrl(rawPreview)
        ? proxyVideoUrl
        : rawPreview ||
          (generation.type !== "image" &&
          (inputs.unsignedUrls?.[0] || generation.providerJobId)
            ? proxyVideoUrl
            : null);

    const outputUrls = (inputs.outputUrls?.length
      ? inputs.outputUrls
      : previewUrl
        ? [previewUrl]
        : []
    ).map((url) => (isAuthOnlyVideoUrl(url) ? proxyVideoUrl : url));

    return NextResponse.json(
      {
        ok: true,
        requestId,
        generation: {
          id: generationId,
          type: generation.type,
          status: generation.status,
          modelSlug: generation.modelSlug,
          safeErrorMessage: generation.safeErrorMessage,
          creditsReserved: generation.creditsReserved,
          creditsCharged: generation.creditsCharged,
          inputs: {
            prompt: inputs.prompt,
            mode: inputs.mode,
            aspectRatio: inputs.aspectRatio,
            hasResult: Boolean(inputs.resultText || previewUrl),
            previewUrl,
            outputUrls,
          },
        },
      },
      { headers: { "x-request-id": requestId } },
    );
  } catch (error) {
    return toErrorResponse(error, requestId);
  }
}
