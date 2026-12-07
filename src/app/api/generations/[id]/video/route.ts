export const instant = false;

import { NextRequest, NextResponse } from "next/server";

import { requireUser } from "@/server/auth/session";
import { connectMongo } from "@/server/db/mongoose";
import { GenerationModel } from "@/server/db/models/generation";
import { getEnv } from "@/server/env";
import { AppError } from "@/server/errors/app-error";
import { toErrorResponse } from "@/server/errors/to-response";
import { createRequestId } from "@/server/logging";
import { openRouterGetVideoJob } from "@/server/ai/openrouter/videos";

type Params = { params: Promise<{ id: string }> };

function isOpenRouterContentUrl(url: string) {
  return /openrouter\.ai\/api\/v1\/videos\/.+\/content/i.test(url);
}

function isOpenRouterMediaUrl(url: string) {
  return /openrouter\.ai\/api\/v1\/videos\/media\//i.test(url);
}

async function resolveSourceUrl(generation: {
  providerJobId?: string | null;
  pollingUrl?: string | null;
  inputs?: unknown;
}) {
  const inputs = (generation.inputs || {}) as {
    signedUrls?: string[];
    unsignedUrls?: string[];
    previewUrl?: string;
    outputUrls?: string[];
  };

  const signed =
    inputs.signedUrls?.[0] ||
    (inputs.previewUrl && isOpenRouterMediaUrl(inputs.previewUrl) ? inputs.previewUrl : null) ||
    (inputs.outputUrls || []).find((u) => isOpenRouterMediaUrl(u)) ||
    null;

  const unsigned =
    inputs.unsignedUrls?.[0] ||
    (inputs.previewUrl && isOpenRouterContentUrl(inputs.previewUrl) ? inputs.previewUrl : null) ||
    (inputs.outputUrls || []).find((u) => isOpenRouterContentUrl(u)) ||
    null;

  if (signed || unsigned) {
    return { url: signed || unsigned!, needsAuth: Boolean(unsigned) && !signed };
  }

  if (!generation.providerJobId && !generation.pollingUrl) {
    return null;
  }

  const job = await openRouterGetVideoJob(
    generation.pollingUrl || generation.providerJobId!,
  );
  if (job.status !== "completed") return null;
  if (job.signedUrls?.[0]) {
    return { url: job.signedUrls[0], needsAuth: false };
  }
  if (job.unsignedUrls?.[0]) {
    return { url: job.unsignedUrls[0], needsAuth: true };
  }
  return null;
}

async function streamVideo(request: NextRequest, { params }: Params) {
  const requestId = createRequestId();
  try {
    const user = await requireUser();
    const { id } = await params;
    await connectMongo();

    const generation = await GenerationModel.findOne({
      _id: id,
      ownerId: user.id,
      deletedAt: null,
    }).lean();

    if (!generation) {
      throw new AppError({ category: "not_found", code: "generation_not_found" });
    }

    const source = await resolveSourceUrl(generation);
    if (!source) {
      throw new AppError({
        category: "not_found",
        code: "video_not_ready",
        publicMessage: "Video is not ready yet.",
      });
    }

    const env = getEnv();
    const range = request.headers.get("range") || undefined;
    const upstream = await fetch(source.url, {
      headers: {
        ...(source.needsAuth && env.OPENROUTER_API_KEY
          ? { Authorization: `Bearer ${env.OPENROUTER_API_KEY}` }
          : {}),
        ...(range ? { Range: range } : {}),
      },
      redirect: "follow",
    });

    if (!upstream.ok && upstream.status !== 206) {
      throw new AppError({
        category: "dependency",
        code: "video_proxy_failed",
        publicMessage: "Could not load the generated video. Try again shortly.",
        status: 502,
      });
    }

    const headers = new Headers();
    headers.set("Content-Type", upstream.headers.get("content-type") || "video/mp4");
    headers.set("Cache-Control", "private, max-age=3600");
    headers.set("Accept-Ranges", upstream.headers.get("accept-ranges") || "bytes");
    const contentLength = upstream.headers.get("content-length");
    if (contentLength) headers.set("Content-Length", contentLength);
    const contentRange = upstream.headers.get("content-range");
    if (contentRange) headers.set("Content-Range", contentRange);
    headers.set("x-request-id", requestId);

    return new NextResponse(upstream.body, {
      status: upstream.status,
      headers,
    });
  } catch (error) {
    return toErrorResponse(error, requestId);
  }
}

export async function GET(request: NextRequest, ctx: Params) {
  return streamVideo(request, ctx);
}

export async function HEAD(request: NextRequest, ctx: Params) {
  return streamVideo(request, ctx);
}
