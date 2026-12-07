export const instant = false;

import { NextRequest, NextResponse } from "next/server";
import { Types } from "mongoose";

import { requireAdmin } from "@/server/auth/session";
import { connectMongo } from "@/server/db/mongoose";
import { PlanModel } from "@/server/db/models/plan";
import { SubscriptionModel } from "@/server/db/models/subscription";
import { UserModel } from "@/server/db/models/user";
import { toErrorResponse } from "@/server/errors/to-response";
import { createRequestId } from "@/server/logging";

export async function GET(request: NextRequest) {
  const requestId = createRequestId();
  try {
    await requireAdmin();
    await connectMongo();

    const status = request.nextUrl.searchParams.get("status");
    const planId = request.nextUrl.searchParams.get("planId");
    const billingPeriod = request.nextUrl.searchParams.get("billingPeriod");
    const q = (request.nextUrl.searchParams.get("q") || "").trim();
    const page = Math.max(1, Number(request.nextUrl.searchParams.get("page") || 1));
    const limit = Math.min(100, Math.max(1, Number(request.nextUrl.searchParams.get("limit") || 20)));

    const filter: Record<string, unknown> = {};
    if (
      status === "active" ||
      status === "expired" ||
      status === "cancelled" ||
      status === "suspended" ||
      status === "pending"
    ) {
      filter.status = status;
    }
    if (planId && Types.ObjectId.isValid(planId)) {
      filter.planId = planId;
    }
    if (billingPeriod === "monthly" || billingPeriod === "yearly") {
      filter.billingPeriod = billingPeriod;
    }

    if (q) {
      const users = await UserModel.find({
        deletedAt: null,
        $or: [
          { email: { $regex: q, $options: "i" } },
          { name: { $regex: q, $options: "i" } },
          { username: { $regex: q, $options: "i" } },
        ],
      })
        .select("_id")
        .lean();
      const userIds = users.map((u) => u._id);
      filter.$or = [
        { userId: { $in: userIds } },
        { "planSnapshot.name": { $regex: q, $options: "i" } },
        { paymentReference: { $regex: q, $options: "i" } },
      ];
    }

    const now = new Date();
    const [
      total,
      subscriptions,
      totalSubscriptions,
      activeSubscriptions,
      expiredSubscriptions,
      activeSubsForRevenue,
      plans,
    ] = await Promise.all([
      SubscriptionModel.countDocuments(filter),
      SubscriptionModel.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate("userId", "email name username avatarUrl")
        .populate("planId", "name slug monthlyPrice currency")
        .lean(),
      SubscriptionModel.countDocuments({}),
      SubscriptionModel.countDocuments({ status: "active", expiresAt: { $gt: now } }),
      SubscriptionModel.countDocuments({
        $or: [{ status: "expired" }, { status: "active", expiresAt: { $lte: now } }],
      }),
      SubscriptionModel.find({ status: "active", expiresAt: { $gt: now } })
        .select("amount billingPeriod")
        .lean(),
      PlanModel.find({ status: { $in: ["active", "inactive"] } })
        .sort({ displayOrder: 1 })
        .select("name slug status")
        .lean(),
    ]);

    let monthlyRevenue = 0;
    for (const sub of activeSubsForRevenue) {
      const amount = Number(sub.amount) || 0;
      monthlyRevenue += sub.billingPeriod === "yearly" ? amount / 12 : amount;
    }

    return NextResponse.json({
      ok: true,
      requestId,
      total,
      page,
      limit,
      subscriptions,
      plans,
      stats: {
        totalSubscriptions,
        activeSubscriptions,
        expiredSubscriptions,
        monthlyRevenue: Math.round(monthlyRevenue * 100) / 100,
      },
    });
  } catch (error) {
    return toErrorResponse(error, requestId);
  }
}
