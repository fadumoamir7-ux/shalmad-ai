export const instant = false;

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { recordAdminActivity } from "@/server/admin/activity";
import { requireAdmin } from "@/server/auth/session";
import { connectMongo } from "@/server/db/mongoose";
import { PlanModel } from "@/server/db/models/plan";
import { AppError } from "@/server/errors/app-error";
import { toErrorResponse } from "@/server/errors/to-response";
import { createRequestId } from "@/server/logging";
import { assertSameOrigin } from "@/server/security/origin";

type Ctx = { params: Promise<{ id: string }> };

const patchSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  slug: z
    .string()
    .trim()
    .regex(/^[a-z0-9-]+$/)
    .optional(),
  description: z.string().max(2000).optional(),
  monthlyPrice: z.number().min(0).optional(),
  yearlyPrice: z.number().min(0).nullable().optional(),
  currency: z.string().optional(),
  billingPeriod: z.enum(["monthly", "yearly", "both"]).optional(),
  includedCredits: z.number().int().min(0).optional(),
  bonusCredits: z.number().int().min(0).optional(),
  maxConcurrentGenerations: z.number().int().min(1).optional(),
  maxImageResolution: z.string().optional(),
  videoDurationLimitSec: z.number().int().min(1).optional(),
  generationHistoryDays: z.number().int().min(1).optional(),
  savedPresets: z.boolean().optional(),
  commercialUse: z.boolean().optional(),
  priorityProcessing: z.boolean().optional(),
  featured: z.boolean().optional(),
  approxVideosLabel: z.string().max(120).optional(),
  status: z.enum(["active", "inactive", "archived"]).optional(),
  features: z.array(z.string()).optional(),
  displayOrder: z.number().int().optional(),
  badge: z.string().nullable().optional(),
});

export async function GET(_request: NextRequest, context: Ctx) {
  const requestId = createRequestId();
  try {
    await requireAdmin();
    const { id } = await context.params;
    await connectMongo();
    const plan = await PlanModel.findById(id).lean();
    if (!plan) throw new AppError({ category: "not_found", code: "plan_not_found" });
    return NextResponse.json({ ok: true, requestId, plan });
  } catch (error) {
    return toErrorResponse(error, requestId);
  }
}

export async function PATCH(request: NextRequest, context: Ctx) {
  const requestId = createRequestId();
  try {
    assertSameOrigin(request);
    const admin = await requireAdmin();
    const { id } = await context.params;
    const body = patchSchema.parse(await request.json());
    await connectMongo();
    const plan = await PlanModel.findByIdAndUpdate(id, { $set: body }, { new: true });
    if (!plan) throw new AppError({ category: "not_found", code: "plan_not_found" });
    await recordAdminActivity({
      adminId: admin.id,
      action: body.status === "archived" ? "plan.archived" : "plan.updated",
      targetType: "plan",
      targetId: id,
      meta: body,
    });
    return NextResponse.json({ ok: true, requestId, plan });
  } catch (error) {
    return toErrorResponse(error, requestId);
  }
}
