export const instant = false;

import { NextResponse } from "next/server";

import { requireUser } from "@/server/auth/session";
import { connectMongo } from "@/server/db/mongoose";
import { AIModelModel } from "@/server/db/models/ai-model";
import { ensurePlatformModelsSynced } from "@/server/ai/capabilities";
import { isOpenRouterConfigured } from "@/server/ai/openrouter/client";
import { isAutoEnabledPlatformModel } from "@/server/ai/platform-models";
import { toErrorResponse } from "@/server/errors/to-response";
import { createRequestId } from "@/server/logging";

export async function GET() {
  const requestId = createRequestId();
  try {
    await requireUser();
    const sync = await ensurePlatformModelsSynced();
    await connectMongo();
    const models = await AIModelModel.find({}).sort({ modality: 1, displayName: 1 }).lean();

    return NextResponse.json(
      {
        ok: true,
        requestId,
        openrouterConfigured: isOpenRouterConfigured(),
        sync,
        models: models.map((model) => {
          const auto = isAutoEnabledPlatformModel(model.slug);
          return {
            id: String(model._id),
            slug: model.slug,
            displayName: model.displayName,
            provider: model.provider,
            modality: model.modality,
            enabled: Boolean(model.enabled || auto),
            available: model.available,
            inputTypes: model.inputTypes,
            outputTypes: model.outputTypes,
            aspectRatios: model.aspectRatios,
            durationsSeconds: model.durationsSeconds,
            resolutions: model.resolutions,
            audioSupported: model.audioSupported,
            supportsMotionControl: model.supportsMotionControl,
            unavailableReason: model.unavailableReason,
            creditCosts: model.creditCosts,
          };
        }),
      },
      { headers: { "x-request-id": requestId } },
    );
  } catch (error) {
    return toErrorResponse(error, requestId);
  }
}
