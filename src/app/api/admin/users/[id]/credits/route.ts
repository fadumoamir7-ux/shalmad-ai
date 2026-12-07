export const instant = false;

import { NextRequest, NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { z } from "zod";

import { recordAdminActivity } from "@/server/admin/activity";
import { requireAdmin } from "@/server/auth/session";
import { adminDeductCredits, adminGrantCredits } from "@/server/credits/wallet";
import { connectMongo } from "@/server/db/mongoose";
import { UserModel } from "@/server/db/models/user";
import { AppError } from "@/server/errors/app-error";
import { toErrorResponse } from "@/server/errors/to-response";
import { createRequestId } from "@/server/logging";
import { assertSameOrigin } from "@/server/security/origin";

type Ctx = { params: Promise<{ id: string }> };

const bodySchema = z.object({
  action: z.enum(["add", "deduct"]),
  amount: z.number().int().positive().max(1_000_000),
  reason: z.string().trim().min(3).max(500),
});

export async function POST(request: NextRequest, context: Ctx) {
  const requestId = createRequestId();
  try {
    assertSameOrigin(request);
    const admin = await requireAdmin();
    const { id } = await context.params;
    const body = bodySchema.parse(await request.json());
    await connectMongo();
    const user = await UserModel.findOne({ _id: id, deletedAt: null }).lean();
    if (!user) throw new AppError({ category: "not_found", code: "user_not_found" });

    const key = `admin-credit:${admin.id}:${id}:${body.action}:${nanoid()}`;
    const result =
      body.action === "add"
        ? await adminGrantCredits({
            userId: id,
            amount: body.amount,
            adminId: admin.id,
            note: body.reason,
            idempotencyKey: key,
          })
        : await adminDeductCredits({
            userId: id,
            amount: body.amount,
            adminId: admin.id,
            note: body.reason,
            idempotencyKey: key,
          });

    await recordAdminActivity({
      adminId: admin.id,
      action: body.action === "add" ? "credits.added" : "credits.deducted",
      targetType: "user",
      targetId: id,
      meta: { amount: body.amount, reason: body.reason },
    });

    return NextResponse.json({ ok: true, requestId, balance: result.balance });
  } catch (error) {
    return toErrorResponse(error, requestId);
  }
}
