export const instant = false;

import { NextRequest, NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { z } from "zod";

import { recordAdminActivity } from "@/server/admin/activity";
import { requireAdmin } from "@/server/auth/session";
import { adminGrantCredits } from "@/server/credits/wallet";
import { connectMongo } from "@/server/db/mongoose";
import { PlanModel } from "@/server/db/models/plan";
import { SubscriptionModel } from "@/server/db/models/subscription";
import { UserModel } from "@/server/db/models/user";
import { AppError } from "@/server/errors/app-error";
import { toErrorResponse } from "@/server/errors/to-response";
import { createRequestId } from "@/server/logging";
import { assertSameOrigin } from "@/server/security/origin";

type Ctx = { params: Promise<{ id: string }> };

const bodySchema = z.object({
  planId: z.string().regex(/^[a-f\d]{24}$/i),
  billingPeriod: z.enum(["monthly", "yearly"]).default("monthly"),
  grantCredits: z.boolean().default(true),
});

export async function PATCH(request: NextRequest, context: Ctx) {
  const requestId = createRequestId();
  try {
    assertSameOrigin(request);
    const admin = await requireAdmin();
    const { id } = await context.params;
    const body = bodySchema.parse(await request.json());
    await connectMongo();

    const [user, plan] = await Promise.all([
      UserModel.findOne({ _id: id, deletedAt: null }),
      PlanModel.findOne({ _id: body.planId, status: "active" }),
    ]);
    if (!user) throw new AppError({ category: "not_found", code: "user_not_found" });
    if (!plan) throw new AppError({ category: "not_found", code: "plan_not_found" });

    const startsAt = new Date();
    const expiresAt = new Date(startsAt);
    if (body.billingPeriod === "yearly") expiresAt.setFullYear(expiresAt.getFullYear() + 1);
    else expiresAt.setMonth(expiresAt.getMonth() + 1);

    await SubscriptionModel.updateMany(
      { userId: id, status: "active" },
      { $set: { status: "cancelled", cancelledAt: new Date() } },
    );

    const amount =
      body.billingPeriod === "yearly" && plan.yearlyPrice != null
        ? plan.yearlyPrice
        : plan.monthlyPrice;

    const subscription = await SubscriptionModel.create({
      userId: id,
      planId: plan._id,
      planSnapshot: {
        name: plan.name,
        slug: plan.slug,
        monthlyPrice: plan.monthlyPrice,
        yearlyPrice: plan.yearlyPrice,
        currency: plan.currency,
        billingPeriod: body.billingPeriod,
        includedCredits: plan.includedCredits,
        bonusCredits: plan.bonusCredits,
      },
      amount,
      currency: plan.currency,
      billingPeriod: body.billingPeriod,
      status: "active",
      startsAt,
      expiresAt,
      meta: { assignedBy: admin.id },
    });

    let balance: number | undefined;
    if (body.grantCredits) {
      const credits = (plan.includedCredits || 0) + (plan.bonusCredits || 0);
      if (credits > 0) {
        const grant = await adminGrantCredits({
          userId: id,
          amount: credits,
          adminId: admin.id,
          note: `Plan grant: ${plan.name}`,
          idempotencyKey: `plan-grant:${subscription._id}:${nanoid()}`,
        });
        // Fix type field for plan grants via a second path — grant uses type grant which is fine
        balance = grant.balance;
      }
    }

    await recordAdminActivity({
      adminId: admin.id,
      action: "user.plan_changed",
      targetType: "user",
      targetId: id,
      meta: { planId: String(plan._id), subscriptionId: String(subscription._id) },
    });

    return NextResponse.json({
      ok: true,
      requestId,
      subscription,
      balance,
    });
  } catch (error) {
    return toErrorResponse(error, requestId);
  }
}
