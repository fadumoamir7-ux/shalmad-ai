export const instant = false;

import { NextResponse } from "next/server";

import { requireUser } from "@/server/auth/session";
import { connectMongo } from "@/server/db/mongoose";
import { AssetModel } from "@/server/db/models/asset";
import { getEnv } from "@/server/env";
import { toErrorResponse } from "@/server/errors/to-response";
import { createRequestId } from "@/server/logging";

export async function GET() {
  const requestId = createRequestId();
  try {
    const user = await requireUser();
    await connectMongo();
    const assets = await AssetModel.find({ ownerId: user.id, deletedAt: null })
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    const publicBase = getEnv().R2_PUBLIC_BASE_URL?.replace(/\/$/, "") || null;

    return NextResponse.json(
      {
        ok: true,
        requestId,
        assets: assets.map((asset) => ({
          id: String(asset._id),
          kind: asset.kind,
          mimeType: asset.mimeType,
          sizeBytes: asset.sizeBytes,
          originalFilename: asset.originalFilename,
          createdAt: asset.createdAt,
          publicUrl: publicBase && asset.r2Key ? `${publicBase}/${asset.r2Key}` : null,
        })),
      },
      { headers: { "x-request-id": requestId } },
    );
  } catch (error) {
    return toErrorResponse(error, requestId);
  }
}
