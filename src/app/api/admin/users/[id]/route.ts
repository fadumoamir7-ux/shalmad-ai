export const instant = false;

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { normalizeStoredRole } from "@/server/auth/roles";
import { destroyAllSessionsForUser, requireAdmin } from "@/server/auth/session";
import { recordAdminActivity } from "@/server/admin/activity";
import { connectMongo } from "@/server/db/mongoose";
import { CreditTransactionModel, CreditWalletModel } from "@/server/db/models/credits";
import { GenerationModel } from "@/server/db/models/generation";
import { PaymentModel } from "@/server/db/models/payment";
import { SubscriptionModel } from "@/server/db/models/subscription";
import { UserModel } from "@/server/db/models/user";
import { AppError } from "@/server/errors/app-error";
import { toErrorResponse } from "@/server/errors/to-response";
import { createRequestId } from "@/server/logging";
import { assertSameOrigin } from "@/server/security/origin";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, context: Ctx) {
  const requestId = createRequestId();
  try {
    await requireAdmin();
    const { id } = await context.params;
    if (!/^[a-f\d]{24}$/i.test(id)) {
      throw new AppError({ category: "validation", code: "invalid_user_id" });
    }
    await connectMongo();
    const user = await UserModel.findOne({ _id: id, deletedAt: null }).lean();
    if (!user) throw new AppError({ category: "not_found", code: "user_not_found" });

    const [wallet, subscriptions, payments, credits, content] = await Promise.all([
      CreditWalletModel.findOne({ userId: id }).lean(),
      SubscriptionModel.find({ userId: id }).sort({ createdAt: -1 }).limit(50).lean(),
      PaymentModel.find({ userId: id }).sort({ submittedAt: -1 }).limit(50).lean(),
      CreditTransactionModel.find({ userId: id }).sort({ createdAt: -1 }).limit(100).lean(),
      GenerationModel.find({ ownerId: id, deletedAt: null })
        .sort({ createdAt: -1 })
        .limit(40)
        .lean(),
    ]);

    return NextResponse.json({
      ok: true,
      requestId,
      user: {
        id: String(user._id),
        email: user.email,
        username: (user as { username?: string }).username || user.name,
        name: user.name,
        avatarUrl: (user as { avatarUrl?: string | null }).avatarUrl || null,
        role: normalizeStoredRole(user.role),
        accountStatus: (user as { accountStatus?: string }).accountStatus || "active",
        createdAt: user.createdAt,
        lastLoginAt: (user as { lastLoginAt?: Date | null }).lastLoginAt || null,
        emailVerifiedAt: user.emailVerifiedAt,
      },
      wallet: { balance: wallet?.balance ?? 0 },
      subscriptions,
      payments,
      creditHistory: credits,
      content,
    });
  } catch (error) {
    return toErrorResponse(error, requestId);
  }
}

const patchSchema = z.object({
  accountStatus: z.enum(["active", "disabled"]).optional(),
  role: z.enum(["user", "admin"]).optional(),
});

export async function PATCH(request: NextRequest, context: Ctx) {
  const requestId = createRequestId();
  try {
    assertSameOrigin(request);
    const admin = await requireAdmin();
    const { id } = await context.params;
    if (!/^[a-f\d]{24}$/i.test(id)) {
      throw new AppError({ category: "validation", code: "invalid_user_id" });
    }
    const body = patchSchema.parse(await request.json());
    await connectMongo();
    const user = await UserModel.findOne({ _id: id, deletedAt: null });
    if (!user) throw new AppError({ category: "not_found", code: "user_not_found" });

    if (body.accountStatus) {
      user.set("accountStatus", body.accountStatus);
      if (body.accountStatus === "disabled") {
        await destroyAllSessionsForUser(id);
      }
      await recordAdminActivity({
        adminId: admin.id,
        action:
          body.accountStatus === "disabled" ? "user.disabled" : "user.enabled",
        targetType: "user",
        targetId: id,
      });
    }

    if (body.role) {
      if (id === admin.id && body.role !== "admin") {
        throw new AppError({
          category: "validation",
          code: "cannot_demote_self",
          publicMessage: "You cannot demote your own ADMIN account.",
        });
      }
      user.role = body.role;
      await destroyAllSessionsForUser(id);
      await recordAdminActivity({
        adminId: admin.id,
        action: "user.role_changed",
        targetType: "user",
        targetId: id,
        meta: { role: body.role },
      });
    }

    await user.save();
    return NextResponse.json({
      ok: true,
      requestId,
      user: {
        id: String(user._id),
        accountStatus: user.get("accountStatus"),
        role: normalizeStoredRole(user.role),
      },
    });
  } catch (error) {
    return toErrorResponse(error, requestId);
  }
}
