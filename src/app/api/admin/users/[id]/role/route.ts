export const instant = false;

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { requireAdmin, destroyAllSessionsForUser } from "@/server/auth/session";
import { normalizeStoredRole, USER_ROLES } from "@/server/auth/roles";
import { recordAdminActivity } from "@/server/admin/activity";
import { connectMongo } from "@/server/db/mongoose";
import { UserModel } from "@/server/db/models/user";
import { AppError } from "@/server/errors/app-error";
import { toErrorResponse } from "@/server/errors/to-response";
import { createRequestId } from "@/server/logging";
import { assertSameOrigin } from "@/server/security/origin";

const bodySchema = z.object({
  role: z.enum(USER_ROLES),
});

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, context: RouteContext) {
  const requestId = createRequestId();
  try {
    assertSameOrigin(request);
    const admin = await requireAdmin();
    const { id } = await context.params;
    const body = bodySchema.parse(await request.json());

    if (!/^[a-f\d]{24}$/i.test(id)) {
      throw new AppError({ category: "validation", code: "invalid_user_id" });
    }

    await connectMongo();
    const target = await UserModel.findOne({ _id: id, deletedAt: null });
    if (!target) {
      throw new AppError({ category: "not_found", code: "user_not_found" });
    }

    const fromRole = normalizeStoredRole(target.role);
    const toRole = body.role;

    if (String(target._id) === admin.id && toRole !== "admin") {
      throw new AppError({
        category: "validation",
        code: "cannot_demote_self",
        publicMessage: "You cannot demote your own ADMIN account.",
      });
    }

    target.role = toRole;
    await target.save();
    await destroyAllSessionsForUser(String(target._id));

    await recordAdminActivity({
      adminId: admin.id,
      action: "user.role_changed",
      targetType: "user",
      targetId: String(target._id),
      meta: { fromRole, toRole },
    });

    return NextResponse.json(
      {
        ok: true,
        requestId,
        user: {
          id: String(target._id),
          email: target.email,
          role: toRole,
        },
      },
      { headers: { "x-request-id": requestId } },
    );
  } catch (error) {
    return toErrorResponse(error, requestId);
  }
}
