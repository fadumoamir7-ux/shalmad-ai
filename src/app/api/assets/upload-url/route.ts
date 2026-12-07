export const instant = false;

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { requireUser } from "@/server/auth/session";
import { connectMongo } from "@/server/db/mongoose";
import { AssetModel } from "@/server/db/models/asset";
import { getEnv } from "@/server/env";
import { createPresignedUpload, isR2Configured } from "@/server/storage/r2";
import { toErrorResponse } from "@/server/errors/to-response";
import { createRequestId } from "@/server/logging";

const bodySchema = z.object({
  kind: z.enum(["image", "video"]),
  mimeType: z.string().min(3),
  sizeBytes: z.number().int().positive(),
  filename: z.string().min(1).max(180),
});

export async function POST(request: NextRequest) {
  const requestId = createRequestId();
  try {
    const user = await requireUser();

    if (!isR2Configured()) {
      return NextResponse.json(
        {
          ok: true,
          unavailable: true,
          requestId,
          message: "File storage is not configured yet (R2 credentials required).",
        },
        { headers: { "x-request-id": requestId } },
      );
    }

    const body = bodySchema.parse(await request.json());
    const upload = await createPresignedUpload({
      userId: user.id,
      kind: body.kind,
      mimeType: body.mimeType,
      sizeBytes: body.sizeBytes,
      filename: body.filename,
    });

    await connectMongo();
    const asset = await AssetModel.create({
      ownerId: user.id,
      kind: body.kind,
      r2Key: upload.key,
      mimeType: body.mimeType,
      sizeBytes: body.sizeBytes,
      originalFilename: body.filename,
    });

    const publicBase = getEnv().R2_PUBLIC_BASE_URL?.replace(/\/$/, "") || null;

    return NextResponse.json(
      {
        ok: true,
        requestId,
        upload: {
          url: upload.url,
          key: upload.key,
          publicUrl: publicBase ? `${publicBase}/${upload.key}` : null,
        },
        asset: {
          id: String(asset._id),
          kind: asset.kind,
          originalFilename: asset.originalFilename,
        },
      },
      { status: 201, headers: { "x-request-id": requestId } },
    );
  } catch (error) {
    return toErrorResponse(error, requestId);
  }
}
