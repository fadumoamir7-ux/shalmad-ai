export const instant = false;

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { requireUser } from "@/server/auth/session";
import {
  ensurePlatformModelsSynced,
  findEnabledModelForTool,
  findUsableModelBySlug,
} from "@/server/ai/capabilities";
import { connectMongo } from "@/server/db/mongoose";
import { GenerationModel } from "@/server/db/models/generation";
import { executeGeneration } from "@/server/generations/runner";
import { reserveCredits } from "@/server/credits/wallet";
import { estimateImageCredits } from "@/lib/image-credit-cost";
import { estimateVideoCredits } from "@/lib/video-credit-cost";
import { toErrorResponse } from "@/server/errors/to-response";
import { createRequestId } from "@/server/logging";
import { AppError } from "@/server/errors/app-error";

const VIDEO_TYPES = new Set([
  "text_to_video",
  "image_to_video",
  "product_ugc",
  "motion_control",
]);

const bodySchema = z.object({
  type: z.enum([
    "director",
    "chat",
    "text_to_video",
    "image_to_video",
    "product_ugc",
    "image",
    "motion_control",
  ]),
  prompt: z.string().trim().min(3).max(4000),
  projectId: z.string().optional(),
  modelSlug: z.string().optional(),
  aspectRatio: z.string().trim().min(3).max(12).optional(),
  durationSeconds: z.number().int().min(1).max(60).optional(),
  resolution: z.string().trim().min(1).max(12).optional(),
  quality: z.enum(["auto", "low", "medium", "high"]).optional(),
  mode: z.enum(["text_to_image", "image_to_image", "product"]).optional(),
  referenceImageUrls: z.array(z.string().min(8).max(6_000_000)).max(8).optional(),
});

export async function GET() {
  const requestId = createRequestId();
  try {
    const user = await requireUser();
    await connectMongo();
    const items = await GenerationModel.find({
      ownerId: user.id,
      deletedAt: null,
    })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    return NextResponse.json(
      {
        ok: true,
        requestId,
        generations: items.map((item) => {
          const inputs = (item.inputs || {}) as {
            previewUrl?: string;
            outputUrls?: string[];
            prompt?: string;
          };
          return {
            id: String(item._id),
            type: item.type,
            status: item.status,
            modelSlug: item.modelSlug,
            createdAt: item.createdAt,
            safeErrorMessage: item.safeErrorMessage,
            previewUrl: inputs.previewUrl || inputs.outputUrls?.[0] || null,
          };
        }),
      },
      { headers: { "x-request-id": requestId } },
    );
  } catch (error) {
    return toErrorResponse(error, requestId);
  }
}

export async function POST(request: NextRequest) {
  const requestId = createRequestId();
  try {
    const user = await requireUser();
    const body = bodySchema.parse(await request.json());
    await ensurePlatformModelsSynced();
    await connectMongo();

    const model = body.modelSlug
      ? await findUsableModelBySlug(body.modelSlug)
      : await findEnabledModelForTool(body.type);

    if (!model) {
      return NextResponse.json(
        {
          ok: true,
          unavailable: true,
          requestId,
          message:
            "No enabled OpenRouter model currently supports this tool. Sync the Model Library after configuring OPENROUTER_API_KEY.",
        },
        { headers: { "x-request-id": requestId } },
      );
    }

    if (body.type === "image" && body.mode === "image_to_image") {
      if (!body.referenceImageUrls?.length) {
        throw new AppError({
          category: "validation",
          code: "reference_required",
          publicMessage: "Upload a reference image for image-to-image.",
        });
      }
    }

    if (body.type === "image_to_video" && !body.referenceImageUrls?.length) {
      throw new AppError({
        category: "validation",
        code: "reference_required",
        publicMessage: "Upload a starting image for image-to-video.",
      });
    }

    // OpenRouter holds estimated video cost until jobs settle — avoid stacking holds.
    if (VIDEO_TYPES.has(body.type)) {
      const activeVideo = await GenerationModel.findOne({
        ownerId: user.id,
        deletedAt: null,
        type: { $in: ["text_to_video", "image_to_video", "product_ugc", "motion_control"] },
        status: { $in: ["queued", "running"] },
      })
        .select({ _id: 1 })
        .lean();

      if (activeVideo) {
        throw new AppError({
          category: "conflict",
          code: "video_already_running",
          publicMessage:
            "A video is already generating. Wait for it to finish, then try again.",
        });
      }
    }

    const durationSeconds = VIDEO_TYPES.has(body.type)
      ? Math.min(Math.max(body.durationSeconds ?? 4, 3), 10)
      : body.durationSeconds;

    const creditsNeeded =
      body.type === "image"
        ? estimateImageCredits(model.slug)
        : VIDEO_TYPES.has(body.type)
          ? estimateVideoCredits(durationSeconds ?? 4, model.slug)
          : 0;

    const created = await GenerationModel.create({
      ownerId: user.id,
      projectId: body.projectId || null,
      type: body.type,
      modelSlug: model.slug,
      status: "queued",
      inputs: {
        prompt: body.prompt,
        ...(body.aspectRatio ? { aspectRatio: body.aspectRatio } : {}),
        ...(durationSeconds != null ? { durationSeconds } : {}),
        ...(body.resolution ? { resolution: body.resolution } : {}),
        ...(body.quality ? { quality: body.quality } : {}),
        ...(body.mode ? { mode: body.mode } : {}),
        ...(body.referenceImageUrls?.length
          ? { referenceImageUrls: body.referenceImageUrls }
          : {}),
      },
      creditsReserved: creditsNeeded,
      creditsCharged: 0,
    });

    if (creditsNeeded > 0) {
      try {
        await reserveCredits({
          userId: user.id,
          amount: creditsNeeded,
          refType: "generation",
          refId: String(created._id),
          idempotencyKey: `reserve:${String(created._id)}`,
        });
      } catch (error) {
        created.status = "failed";
        created.errorCode = "insufficient_credits";
        created.safeErrorMessage = "You do not have enough credits for this generation.";
        created.creditsReserved = 0;
        await created.save();
        throw error;
      }
    }

    // Image + video jobs can take minutes — start in background and let the client poll.
    if (body.type === "image" || VIDEO_TYPES.has(body.type)) {
      void executeGeneration(String(created._id), user.id).catch(() => {
        /* runner persists failure + refund */
      });

      return NextResponse.json(
        {
          ok: true,
          requestId,
          generation: {
            id: String(created._id),
            status: "queued",
            modelSlug: created.modelSlug,
            safeErrorMessage: null,
            previewUrl: null,
            creditsReserved: created.creditsReserved,
            creditsCharged: 0,
          },
        },
        { status: 201, headers: { "x-request-id": requestId } },
      );
    }

    const generation = await executeGeneration(String(created._id), user.id);
    const inputs = (generation.inputs || {}) as {
      previewUrl?: string;
      outputUrls?: string[];
    };

    return NextResponse.json(
      {
        ok: true,
        requestId,
        generation: {
          id: String(generation._id),
          status: generation.status,
          modelSlug: generation.modelSlug,
          safeErrorMessage: generation.safeErrorMessage,
          previewUrl: inputs.previewUrl || inputs.outputUrls?.[0] || null,
          creditsReserved: generation.creditsReserved,
          creditsCharged: generation.creditsCharged,
        },
      },
      { status: 201, headers: { "x-request-id": requestId } },
    );
  } catch (error) {
    return toErrorResponse(error, requestId);
  }
}
