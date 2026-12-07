export const instant = false;

import { NextRequest, NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { z } from "zod";

import { recordAdminActivity } from "@/server/admin/activity";
import { requireAdmin } from "@/server/auth/session";
import { adminGrantCredits } from "@/server/credits/wallet";
import { connectMongo } from "@/server/db/mongoose";
import { CreditWalletModel } from "@/server/db/models/credits";
import { PaymentModel } from "@/server/db/models/payment";
import { PlanModel } from "@/server/db/models/plan";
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
      throw new AppError({ category: "validation", code: "invalid_subscription_id" });
    }
    await connectMongo();

    const subscription = await SubscriptionModel.findById(id)
      .populate("userId", "email name username avatarUrl role accountStatus")
      .populate("planId", "name slug monthlyPrice yearlyPrice currency includedCredits bonusCredits status")
      .lean();
    if (!subscription) {
      throw new AppError({ category: "not_found", code: "subscription_not_found" });
    }

    const userDoc = subscription.userId as {
      _id?: { toString(): string };
      email?: string;
      name?: string;
      username?: string;
      avatarUrl?: string | null;
    } | null;
    const userId = userDoc?._id ? String(userDoc._id) : String(subscription.userId);

    const [wallet, payment, plans] = await Promise.all([
      CreditWalletModel.findOne({ userId }).lean(),
      subscription.paymentId
        ? PaymentModel.findById(subscription.paymentId).lean()
        : PaymentModel.findOne({ subscriptionId: id }).sort({ submittedAt: -1 }).lean(),
      PlanModel.find({ status: "active" }).sort({ displayOrder: 1, monthlyPrice: 1 }).lean(),
    ]);

    const snapshot = subscription.planSnapshot || {};

    return NextResponse.json({
      ok: true,
      requestId,
      subscription: {
        id: String(subscription._id),
        status: subscription.status,
        amount: subscription.amount,
        currency: subscription.currency,
        billingPeriod: subscription.billingPeriod,
        startsAt: subscription.startsAt,
        expiresAt: subscription.expiresAt,
        paymentReference: subscription.paymentReference,
        planSnapshot: snapshot,
        planId: subscription.planId
          ? String((subscription.planId as { _id?: unknown })._id || subscription.planId)
          : null,
        createdAt: subscription.createdAt,
      },
      user: {
        id: userId,
        email: userDoc?.email || "",
        name: userDoc?.name || "",
        username: userDoc?.username || "",
        avatarUrl: userDoc?.avatarUrl || null,
      },
      wallet: { balance: wallet?.balance ?? 0 },
      payment: payment
        ? {
            id: String(payment._id),
            status: payment.status,
            amount: payment.amount,
            currency: payment.currency,
            method: payment.method,
            transactionReference: payment.transactionReference,
            submittedAt: payment.submittedAt,
          }
        : null,
      plan: {
        name: (snapshot as { name?: string }).name || (subscription.planId as { name?: string })?.name,
        includedCredits:
          (snapshot as { includedCredits?: number }).includedCredits ??
          (subscription.planId as { includedCredits?: number })?.includedCredits ??
          0,
        bonusCredits:
          (snapshot as { bonusCredits?: number }).bonusCredits ??
          (subscription.planId as { bonusCredits?: number })?.bonusCredits ??
          0,
      },
      plans,
    });
  } catch (error) {
    return toErrorResponse(error, requestId);
  }
}

const changePlanSchema = z.object({
  action: z.literal("change_plan"),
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
    const body = changePlanSchema.parse(await request.json());
    await connectMongo();

    const existing = await SubscriptionModel.findById(id);
    if (!existing) throw new AppError({ category: "not_found", code: "subscription_not_found" });

    const plan = await PlanModel.findOne({ _id: body.planId, status: "active" });
    if (!plan) throw new AppError({ category: "not_found", code: "plan_not_found" });

    const userId = String(existing.userId);
    const user = await UserModel.findOne({ _id: userId, deletedAt: null });
    if (!user) throw new AppError({ category: "not_found", code: "user_not_found" });

    const startsAt = new Date();
    const expiresAt = new Date(startsAt);
    if (body.billingPeriod === "yearly") expiresAt.setFullYear(expiresAt.getFullYear() + 1);
    else expiresAt.setMonth(expiresAt.getMonth() + 1);

    await SubscriptionModel.updateMany(
      { userId, status: "active", _id: { $ne: existing._id } },
      { $set: { status: "cancelled", cancelledAt: new Date() } },
    );

    const amount =
      body.billingPeriod === "yearly" && plan.yearlyPrice != null
        ? plan.yearlyPrice
        : plan.monthlyPrice;

    existing.planId = plan._id;
    existing.planSnapshot = {
      name: plan.name,
      slug: plan.slug,
      monthlyPrice: plan.monthlyPrice,
      yearlyPrice: plan.yearlyPrice,
      currency: plan.currency,
      billingPeriod: body.billingPeriod,
      includedCredits: plan.includedCredits,
      bonusCredits: plan.bonusCredits,
    };
    existing.amount = amount;
    existing.currency = plan.currency;
    existing.billingPeriod = body.billingPeriod;
    existing.status = "active";
    existing.startsAt = startsAt;
    existing.expiresAt = expiresAt;
    existing.cancelledAt = null;
    existing.suspendedAt = null;
    existing.meta = {
      ...(existing.meta || {}),
      changedBy: admin.id,
      changedAt: new Date().toISOString(),
    };
    await existing.save();

    let balance: number | undefined;
    if (body.grantCredits) {
      const credits = (plan.includedCredits || 0) + (plan.bonusCredits || 0);
      if (credits > 0) {
        const grant = await adminGrantCredits({
          userId,
          amount: credits,
          adminId: admin.id,
          note: `Subscription plan change: ${plan.name}`,
          idempotencyKey: `sub-plan-grant:${existing._id}:${nanoid()}`,
        });
        balance = grant.balance;
      }
    }

    await recordAdminActivity({
      adminId: admin.id,
      action: "subscription.plan_changed",
      targetType: "subscription",
      targetId: id,
      meta: { planId: String(plan._id), userId },
    });

    return NextResponse.json({
      ok: true,
      requestId,
      subscription: existing,
      balance,
    });
  } catch (error) {
    return toErrorResponse(error, requestId);
  }
}
