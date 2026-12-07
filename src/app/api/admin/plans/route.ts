export const instant = false;

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { recordAdminActivity } from "@/server/admin/activity";
import { requireAdmin } from "@/server/auth/session";
import { connectMongo } from "@/server/db/mongoose";
import { PlanModel } from "@/server/db/models/plan";
import { SubscriptionModel } from "@/server/db/models/subscription";
import { toErrorResponse } from "@/server/errors/to-response";
import { createRequestId } from "@/server/logging";
import { assertSameOrigin } from "@/server/security/origin";

const planBodySchema = z.object({
  name: z.string().trim().min(2).max(80),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9-]+$/, "Slug must be lowercase letters, numbers, and hyphens"),
  description: z.string().max(2000).default(""),
  monthlyPrice: z.number().min(0),
  yearlyPrice: z.number().min(0).nullable().optional(),
  currency: z.string().trim().min(3).max(8).default("USD"),
  billingPeriod: z.enum(["monthly", "yearly", "both"]).default("monthly"),
  includedCredits: z.number().int().min(0),
  bonusCredits: z.number().int().min(0).default(0),
  maxConcurrentGenerations: z.number().int().min(1).default(1),
  maxImageResolution: z.string().trim().min(1).default("1024x1024"),
  videoDurationLimitSec: z.number().int().min(1).default(15),
  generationHistoryDays: z.number().int().min(1).default(7),
  savedPresets: z.boolean().default(false),
  commercialUse: z.boolean().default(true),
  priorityProcessing: z.boolean().default(false),
  featured: z.boolean().default(false),
  approxVideosLabel: z.string().max(120).default(""),
  status: z.enum(["active", "inactive", "archived"]).default("active"),
  features: z.array(z.string().trim().min(1)).default([]),
  displayOrder: z.number().int().default(0),
  badge: z.string().trim().nullable().optional(),
});

export async function GET(request: NextRequest) {
  const requestId = createRequestId();
  try {
    await requireAdmin();
    await connectMongo();

    const status = request.nextUrl.searchParams.get("status");
    const billingPeriod = request.nextUrl.searchParams.get("billingPeriod");
    const q = (request.nextUrl.searchParams.get("q") || "").trim();

    const filter: Record<string, unknown> = {};
    if (status === "active" || status === "inactive" || status === "archived") {
      filter.status = status;
    }
    if (billingPeriod === "monthly" || billingPeriod === "yearly" || billingPeriod === "both") {
      filter.billingPeriod = billingPeriod;
    }
    if (q) {
      filter.$or = [
        { name: { $regex: q, $options: "i" } },
        { slug: { $regex: q, $options: "i" } },
        { description: { $regex: q, $options: "i" } },
      ];
    }

    const now = new Date();
    const [plans, totalPlans, activePlans, inactivePlans, archivedPlans, activeSubs] =
      await Promise.all([
        PlanModel.find(filter).sort({ displayOrder: 1, createdAt: -1 }).lean(),
        PlanModel.countDocuments({}),
        PlanModel.countDocuments({ status: "active" }),
        PlanModel.countDocuments({ status: "inactive" }),
        PlanModel.countDocuments({ status: "archived" }),
        SubscriptionModel.find({
          status: "active",
          expiresAt: { $gt: now },
        })
          .select("planId amount billingPeriod")
          .lean(),
      ]);

    const subscriberByPlan = new Map<string, number>();
    let monthlyRevenue = 0;
    for (const sub of activeSubs) {
      const planKey = String(sub.planId);
      subscriberByPlan.set(planKey, (subscriberByPlan.get(planKey) || 0) + 1);
      const amount = Number(sub.amount) || 0;
      monthlyRevenue +=
        sub.billingPeriod === "yearly" ? amount / 12 : amount;
    }

    const enriched = plans.map((plan) => ({
      ...plan,
      _id: String(plan._id),
      subscriberCount: subscriberByPlan.get(String(plan._id)) || 0,
    }));

    return NextResponse.json({
      ok: true,
      requestId,
      plans: enriched,
      stats: {
        totalPlans,
        activePlans,
        inactivePlans,
        archivedPlans,
        totalSubscribers: activeSubs.length,
        monthlyRevenue: Math.round(monthlyRevenue * 100) / 100,
      },
    });
  } catch (error) {
    return toErrorResponse(error, requestId);
  }
}

export async function POST(request: NextRequest) {
  const requestId = createRequestId();
  try {
    assertSameOrigin(request);
    const admin = await requireAdmin();
    const body = planBodySchema.parse(await request.json());
    await connectMongo();

    const existing = await PlanModel.findOne({ slug: body.slug }).lean();
    if (existing) {
      return NextResponse.json(
        {
          ok: false,
          requestId,
          error: { message: "A plan with this slug already exists." },
        },
        { status: 409 },
      );
    }

    const plan = await PlanModel.create(body);
    await recordAdminActivity({
      adminId: admin.id,
      action: "plan.created",
      targetType: "plan",
      targetId: String(plan._id),
      meta: { slug: plan.slug },
    });
    return NextResponse.json({ ok: true, requestId, plan }, { status: 201 });
  } catch (error) {
    return toErrorResponse(error, requestId);
  }
}
