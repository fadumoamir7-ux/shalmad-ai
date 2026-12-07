export const instant = false;

import { NextRequest, NextResponse } from "next/server";

import { recordAdminActivity } from "@/server/admin/activity";
import { requireAdmin } from "@/server/auth/session";
import { connectMongo } from "@/server/db/mongoose";
import { GenerationModel } from "@/server/db/models/generation";
import { AppError } from "@/server/errors/app-error";
import { toErrorResponse } from "@/server/errors/to-response";
import { createRequestId } from "@/server/logging";
import { assertSameOrigin } from "@/server/security/origin";

type Ctx = { params: Promise<{ id: string }> };

export async function DELETE(request: NextRequest, context: Ctx) {
  const requestId = createRequestId();
  try {
    assertSameOrigin(request);
    const admin = await requireAdmin();
    const { id } = await context.params;
    await connectMongo();
    const gen = await GenerationModel.findByIdAndUpdate(
      id,
      { $set: { deletedAt: new Date() } },
      { new: true },
    );
    if (!gen) throw new AppError({ category: "not_found", code: "content_not_found" });
    await recordAdminActivity({
      adminId: admin.id,
      action: "content.removed",
      targetType: "generation",
      targetId: id,
    });
    return NextResponse.json({ ok: true, requestId });
  } catch (error) {
    return toErrorResponse(error, requestId);
  }
}
