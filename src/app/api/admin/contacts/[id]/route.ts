export const instant = false;

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { recordAdminActivity } from "@/server/admin/activity";
import { requireAdmin } from "@/server/auth/session";
import { connectMongo } from "@/server/db/mongoose";
import { ContactSubmissionModel } from "@/server/db/models/contact";
import { AppError } from "@/server/errors/app-error";
import { toErrorResponse } from "@/server/errors/to-response";
import { createRequestId } from "@/server/logging";
import { assertSameOrigin } from "@/server/security/origin";

type Ctx = { params: Promise<{ id: string }> };

const bodySchema = z.object({
  status: z.enum(["new", "read", "replied", "archived"]).optional(),
  notes: z.string().max(2000).optional(),
});

export async function PATCH(request: NextRequest, context: Ctx) {
  const requestId = createRequestId();
  try {
    assertSameOrigin(request);
    const admin = await requireAdmin();
    const { id } = await context.params;
    const body = bodySchema.parse(await request.json());
    await connectMongo();

    const doc = await ContactSubmissionModel.findById(id);
    if (!doc) {
      throw new AppError({ category: "not_found", code: "contact_not_found" });
    }

    if (body.status) {
      doc.status = body.status;
      doc.set("handledBy", admin.id);
      doc.handledAt = new Date();
    }
    if (typeof body.notes === "string") {
      doc.notes = body.notes;
    }
    await doc.save();

    await recordAdminActivity({
      adminId: admin.id,
      action: "contact.status_changed",
      targetType: "contact",
      targetId: id,
      meta: { status: doc.status },
    });

    return NextResponse.json({ ok: true, requestId, item: doc });
  } catch (error) {
    return toErrorResponse(error, requestId);
  }
}
