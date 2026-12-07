export const instant = false;

import { NextRequest, NextResponse } from "next/server";
import { Types } from "mongoose";

import { requireAdmin } from "@/server/auth/session";
import { connectMongo } from "@/server/db/mongoose";
import { CreditTransactionModel, CreditWalletModel } from "@/server/db/models/credits";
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

    const q = (request.nextUrl.searchParams.get("q") || "").trim();
    const planId = request.nextUrl.searchParams.get("planId");
    const balanceFilter = request.nextUrl.searchParams.get("balance");
    const page = Math.max(1, Number(request.nextUrl.searchParams.get("page") || 1));
    const limit = Math.min(100, Math.max(1, Number(request.nextUrl.searchParams.get("limit") || 20)));
    const now = new Date();

    const userFilter: Record<string, unknown> = { deletedAt: null };
    if (q) {
      userFilter.$or = [
        { email: { $regex: q, $options: "i" } },
        { username: { $regex: q, $options: "i" } },
        { name: { $regex: q, $options: "i" } },
      ];
    }

    if (planId && Types.ObjectId.isValid(planId)) {
      const subs = await SubscriptionModel.find({
        planId,
        status: "active",
        expiresAt: { $gt: now },
      })
        .select("userId")
        .lean();
      const ids = subs.map((s) => s.userId);
      userFilter._id = { $in: ids };
    }

    let candidateUsers = await UserModel.find(userFilter)
      .sort({ createdAt: -1 })
      .select("email name username avatarUrl createdAt")
      .lean();

    const allIds = candidateUsers.map((u) => u._id);
    const wallets = await CreditWalletModel.find({ userId: { $in: allIds } }).lean();
    const walletMap = new Map(wallets.map((w) => [String(w.userId), w.balance]));

    if (balanceFilter === "zero") {
      candidateUsers = candidateUsers.filter((u) => (walletMap.get(String(u._id)) ?? 0) === 0);
    } else if (balanceFilter === "low") {
      candidateUsers = candidateUsers.filter((u) => {
        const bal = walletMap.get(String(u._id)) ?? 0;
        return bal > 0 && bal < 500;
      });
    } else if (balanceFilter === "healthy") {
      candidateUsers = candidateUsers.filter((u) => (walletMap.get(String(u._id)) ?? 0) >= 500);
    }

    const total = candidateUsers.length;
    const pageUsers = candidateUsers.slice((page - 1) * limit, page * limit);
    const pageIds = pageUsers.map((u) => u._id);

    const activeSubs = await SubscriptionModel.find({
      userId: { $in: pageIds },
      status: "active",
      expiresAt: { $gt: now },
    })
      .sort({ createdAt: -1 })
      .select("userId planSnapshot planId")
      .populate("planId", "name slug")
      .lean();

    const planByUser = new Map<string, string>();
    for (const sub of activeSubs) {
      const uid = String(sub.userId);
      if (planByUser.has(uid)) continue;
      const name =
        (sub.planSnapshot as { name?: string } | undefined)?.name ||
        (sub.planId as { name?: string } | null)?.name ||
        "Plan";
      planByUser.set(uid, name);
    }

    const [issuedAgg, deductedAgg, walletTotals, plans] = await Promise.all([
      CreditTransactionModel.aggregate([
        { $match: { amount: { $gt: 0 } } },
        { $group: { _id: null, total: { $sum: "$amount" } } },
      ]),
      CreditTransactionModel.aggregate([
        { $match: { amount: { $lt: 0 } } },
        { $group: { _id: null, total: { $sum: "$amount" } } },
      ]),
      CreditWalletModel.aggregate([
        { $group: { _id: null, total: { $sum: "$balance" }, wallets: { $sum: 1 } } },
      ]),
      PlanModel.find({ status: { $in: ["active", "inactive"] } })
        .sort({ displayOrder: 1 })
        .select("name slug")
        .lean(),
    ]);

    const circulation = walletTotals[0]?.total ?? 0;
    const walletCount = walletTotals[0]?.wallets ?? 0;
    const lowBalance = await CreditWalletModel.countDocuments({
      balance: { $gt: 0, $lt: 500 },
    });

    return NextResponse.json({
      ok: true,
      requestId,
      total,
      page,
      limit,
      wallets: pageUsers.map((u) => ({
        userId: String(u._id),
        email: u.email,
        name: u.name,
        username: (u as { username?: string }).username || u.name,
        avatarUrl: (u as { avatarUrl?: string | null }).avatarUrl || null,
        balance: walletMap.get(String(u._id)) ?? 0,
        plan: planByUser.get(String(u._id)) || "—",
      })),
      plans,
      stats: {
        walletCount,
        circulation,
        totalIssued: issuedAgg[0]?.total ?? 0,
        totalDeducted: Math.abs(deductedAgg[0]?.total ?? 0),
        lowBalance,
      },
    });
  } catch (error) {
    return toErrorResponse(error, requestId);
  }
}
