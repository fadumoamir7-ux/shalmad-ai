export const instant = false;

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { nanoid } from "nanoid";

import { requireAdmin } from "@/server/auth/session";
import { adminGrantCredits } from "@/server/credits/wallet";
import { AdminActivityModel } from "@/server/db/models/settings";
import { connectMongo } from "@/server/db/mongoose";
import { toErrorResponse } from "@/server/errors/to-response";
import { createRequestId } from "@/server/logging";
import { assertSameOrigin } from "@/server/security/origin";

const bodySchema = z.object({
  userId: z.string().min(1),
  amount: z.number().int().positive().max(1_000_000),
  note: z.string().max(500).optional(),
});

export async function POST(request: NextRequest) {
  const requestId = createRequestId();
  try {
    assertSameOrigin(request);
    const admin = await requireAdmin();
    const body = bodySchema.parse(await request.json());
    const result = await adminGrantCredits({
      userId: body.userId,
      amount: body.amount,
      adminId: admin.id,
      note: body.note,
      idempotencyKey: `grant:${admin.id}:${body.userId}:${body.amount}:${nanoid(8)}`,
    });

    await connectMongo();
    await AdminActivityModel.create({
      adminId: admin.id,
      action: "credits.grant",
      targetType: "user",
      targetId: body.userId,
      meta: { amount: body.amount, note: body.note },
    });

    return NextResponse.json(
      { ok: true, requestId, balance: result.balance },
      { headers: { "x-request-id": requestId } },
    );
  } catch (error) {
    return toErrorResponse(error, requestId);
  }
}
