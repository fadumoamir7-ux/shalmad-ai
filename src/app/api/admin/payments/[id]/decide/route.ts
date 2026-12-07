export const instant = false;

import { NextRequest, NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { z } from "zod";

import { recordAdminActivity } from "@/server/admin/activity";
import { requireAdmin } from "@/server/auth/session";
import { adminGrantCredits } from "@/server/credits/wallet";
import { connectMongo } from "@/server/db/mongoose";
import { PaymentModel } from "@/server/db/models/payment";
import { PlanModel } from "@/server/db/models/plan";
import { SubscriptionModel } from "@/server/db/models/subscription";
import { AppError } from "@/server/errors/app-error";
import { toErrorResponse } from "@/server/errors/to-response";
import { createRequestId } from "@/server/logging";
import { assertSameOrigin } from "@/server/security/origin";

type Ctx = { params: Promise<{ id: string }> };

const bodySchema = z.object({
  decision: z.enum(["approved", "rejected"]),
  note: z.string().max(500).optional(),
});

export async function POST(request: NextRequest, context: Ctx) {
  const requestId = createRequestId();
  try {
    assertSameOrigin(request);
    const admin = await requireAdmin();
    const { id } = await context.params;
    const body = bodySchema.parse(await request.json());
    await connectMongo();

    const payment = await PaymentModel.findById(id);
    if (!payment) throw new AppError({ category: "not_found", code: "payment_not_found" });

    if (payment.status !== "pending") {
      throw new AppError({
        category: "conflict",
        code: "payment_already_decided",
        publicMessage: "This payment was already processed.",
      });
    }

    if (body.decision === "rejected") {
      payment.status = "rejected";
      payment.verifiedAt = new Date();
      payment.verifiedBy = admin.id as unknown as typeof payment.verifiedBy;
      payment.verificationNote = body.note || "";
      await payment.save();
      await recordAdminActivity({
        adminId: admin.id,
        action: "payment.rejected",
        targetType: "payment",
        targetId: id,
      });
      return NextResponse.json({ ok: true, requestId, payment });
    }

    // Idempotent approval: claim fulfillment key first.
    const fulfillmentKey = `pay-fulfill:${id}`;
    const claimed = await PaymentModel.findOneAndUpdate(
      { _id: id, status: "pending", fulfillmentKey: { $exists: false } },
      {
        $set: {
          status: "approved",
          verifiedAt: new Date(),
          verifiedBy: admin.id,
          verificationNote: body.note || "",
          fulfillmentKey,
        },
      },
      { new: true },
    );

    if (!claimed) {
      throw new AppError({
        category: "conflict",
        code: "payment_already_decided",
        publicMessage: "This payment was already processed.",
      });
    }

    let creditsGranted = 0;
    if (claimed.type === "credits" || claimed.creditsGranted > 0) {
      creditsGranted = claimed.creditsGranted || 0;
    }

    if (claimed.planId) {
      const plan = await PlanModel.findById(claimed.planId);
      if (plan) {
        creditsGranted =
          creditsGranted || (plan.includedCredits || 0) + (plan.bonusCredits || 0);
        const startsAt = new Date();
        const expiresAt = new Date(startsAt);
        expiresAt.setMonth(expiresAt.getMonth() + 1);
        await SubscriptionModel.updateMany(
          { userId: claimed.userId, status: "active" },
          { $set: { status: "cancelled", cancelledAt: new Date() } },
        );
        const sub = await SubscriptionModel.create({
          userId: claimed.userId,
          planId: plan._id,
          planSnapshot: {
            name: plan.name,
            slug: plan.slug,
            monthlyPrice: plan.monthlyPrice,
            yearlyPrice: plan.yearlyPrice,
            currency: plan.currency,
            billingPeriod: "monthly",
            includedCredits: plan.includedCredits,
            bonusCredits: plan.bonusCredits,
          },
          amount: claimed.amount,
          currency: claimed.currency,
          billingPeriod: "monthly",
          status: "active",
          startsAt,
          expiresAt,
          paymentId: claimed._id,
          paymentReference: claimed.transactionReference,
        });
        claimed.subscriptionId = sub._id;
      }
    }

    if (creditsGranted > 0) {
      await adminGrantCredits({
        userId: String(claimed.userId),
        amount: creditsGranted,
        adminId: admin.id,
        note: `Payment approval ${claimed.transactionReference}`,
        idempotencyKey: `${fulfillmentKey}:credits:${nanoid(8)}`,
      });
      claimed.creditsGranted = creditsGranted;
      await claimed.save();
    }

    await recordAdminActivity({
      adminId: admin.id,
      action: "payment.approved",
      targetType: "payment",
      targetId: id,
      meta: { creditsGranted },
    });

    return NextResponse.json({ ok: true, requestId, payment: claimed });
  } catch (error) {
    return toErrorResponse(error, requestId);
  }
}
