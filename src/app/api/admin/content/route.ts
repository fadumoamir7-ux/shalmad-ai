export const instant = false;

import { NextRequest, NextResponse } from "next/server";

import { requireAdmin } from "@/server/auth/session";
import { connectMongo } from "@/server/db/mongoose";
import { AssetModel } from "@/server/db/models/asset";
import { GenerationModel } from "@/server/db/models/generation";
import { getEnv } from "@/server/env";
import { toErrorResponse } from "@/server/errors/to-response";
import { createRequestId } from "@/server/logging";

export async function GET(request: NextRequest) {
  const requestId = createRequestId();
  try {
    await requireAdmin();
    await connectMongo();
    const type = request.nextUrl.searchParams.get("type");
    const page = Math.max(1, Number(request.nextUrl.searchParams.get("page") || 1));
    const limit = Math.min(100, Math.max(1, Number(request.nextUrl.searchParams.get("limit") || 24)));
    const filter: Record<string, unknown> = { deletedAt: null };
    if (type === "image" || type === "text_to_video" || type === "image_to_video" || type === "product_ugc") {
      filter.type = type;
    }
    const [total, items] = await Promise.all([
      GenerationModel.countDocuments(filter),
      GenerationModel.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate("ownerId", "email username name")
        .lean(),
    ]);

    const assetIds = items.flatMap((g) => g.outputAssetIds || []);
    const assets = await AssetModel.find({ _id: { $in: assetIds } }).lean();
    const base = getEnv().R2_PUBLIC_BASE_URL?.replace(/\/$/, "") || "";
    const assetMap = new Map(assets.map((a) => [String(a._id), a]));

    return NextResponse.json({
      ok: true,
      requestId,
      total,
      page,
      limit,
      items: items.map((g) => {
        const asset = (g.outputAssetIds || [])
          .map((aid: unknown) => assetMap.get(String(aid)))
          .find(Boolean);
        return {
          id: String(g._id),
          type: g.type,
          status: g.status,
          createdAt: g.createdAt,
          owner: g.ownerId,
          previewUrl: asset && base ? `${base}/${asset.r2Key}` : null,
        };
      }),
    });
  } catch (error) {
    return toErrorResponse(error, requestId);
  }
}
