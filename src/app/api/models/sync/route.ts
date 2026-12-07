export const instant = false;

import { NextRequest, NextResponse } from "next/server";

import { requireAdmin } from "@/server/auth/session";
import { syncOpenRouterModels } from "@/server/ai/capabilities";
import { AdminActivityModel } from "@/server/db/models/settings";
import { connectMongo } from "@/server/db/mongoose";
import { toErrorResponse } from "@/server/errors/to-response";
import { createRequestId } from "@/server/logging";
import { assertSameOrigin } from "@/server/security/origin";

export async function POST(request: NextRequest) {
  const requestId = createRequestId();
  try {
    assertSameOrigin(request);
    const admin = await requireAdmin();
    const result = await syncOpenRouterModels();
    await connectMongo();
    await AdminActivityModel.create({
      adminId: admin.id,
      action: "models.sync",
      meta: result,
    });

    return NextResponse.json(
      { ok: true, requestId, ...result },
      { headers: { "x-request-id": requestId } },
    );
  } catch (error) {
    return toErrorResponse(error, requestId);
  }
}
