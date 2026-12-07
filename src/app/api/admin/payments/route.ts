export const instant = false;

import { NextRequest, NextResponse } from "next/server";
import { Types } from "mongoose";

import { requireAdmin } from "@/server/auth/session";
import { connectMongo } from "@/server/db/mongoose";
import { PaymentModel } from "@/server/db/models/payment";
import { PlanModel } from "@/server/db/models/plan";
import { UserModel } from "@/server/db/models/user";
import { toErrorResponse } from "@/server/errors/to-response";
import { createRequestId } from "@/server/logging";

export async function GET(request: NextRequest) {
  const requestId = createRequestId();
  try {
    await requireAdmin();
    await connectMongo();

    const status = request.nextUrl.searchParams.get("status");
    const type = request.nextUrl.searchParams.get("type");
    const planId = request.nextUrl.searchParams.get("planId");
    const q = (request.nextUrl.searchParams.get("q") || "").trim();
    const page = Math.max(1, Number(request.nextUrl.searchParams.get("page") || 1));
    const limit = Math.min(100, Math.max(1, Number(request.nextUrl.searchParams.get("limit") || 20)));

    const filter: Record<string, unknown> = {};
    if (status === "pending" || status === "approved" || status === "rejected") {
      filter.status = status;
    }
    if (type === "subscription" || type === "credits" || type === "other") {
      filter.type = type;
    }
    if (planId && Types.ObjectId.isValid(planId)) {
      filter.planId = planId;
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
        { transactionReference: { $regex: q, $options: "i" } },
        { payerInfo: { $regex: q, $options: "i" } },
        { creditPackageLabel: { $regex: q, $options: "i" } },
      ];
    }

    const [
      total,
      payments,
      totalPayments,
      pendingPayments,
      approvedPayments,
      rejectedPayments,
      approvedAgg,
      plans,
    ] = await Promise.all([
      PaymentModel.countDocuments(filter),
      PaymentModel.find(filter)
        .sort({ submittedAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate("userId", "email name username avatarUrl")
        .populate("planId", "name slug monthlyPrice")
        .populate("verifiedBy", "email username")
        .lean(),
      PaymentModel.countDocuments({}),
      PaymentModel.countDocuments({ status: "pending" }),
      PaymentModel.countDocuments({ status: "approved" }),
      PaymentModel.countDocuments({ status: "rejected" }),
      PaymentModel.aggregate([
        { $match: { status: "approved" } },
        { $group: { _id: null, total: { $sum: "$amount" }, count: { $sum: 1 } } },
      ]),
      PlanModel.find({ status: { $in: ["active", "inactive", "archived"] } })
        .sort({ displayOrder: 1 })
        .select("name slug")
        .lean(),
    ]);

    return NextResponse.json({
      ok: true,
      requestId,
      total,
      page,
      limit,
      payments,
      plans,
      stats: {
        totalPayments,
        pendingPayments,
        approvedPayments,
        rejectedPayments,
        approvedRevenue: approvedAgg[0]?.total ?? 0,
      },
    });
  } catch (error) {
    return toErrorResponse(error, requestId);
  }
}
