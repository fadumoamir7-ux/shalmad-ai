export const instant = false;

import { NextRequest, NextResponse } from "next/server";

import { normalizeStoredRole } from "@/server/auth/roles";
import { requireAdmin } from "@/server/auth/session";
import { connectMongo } from "@/server/db/mongoose";
import { CreditWalletModel } from "@/server/db/models/credits";
import { SubscriptionModel } from "@/server/db/models/subscription";
import { UserModel } from "@/server/db/models/user";
import { toErrorResponse } from "@/server/errors/to-response";
import { createRequestId } from "@/server/logging";

export async function GET(request: NextRequest) {
  const requestId = createRequestId();
  try {
    await requireAdmin();
    await connectMongo();

    const { searchParams } = request.nextUrl;
    const q = (searchParams.get("q") || "").trim();
    const status = searchParams.get("status");
    const role = searchParams.get("role");
    const page = Math.max(1, Number(searchParams.get("page") || 1));
    const limit = Math.min(100, Math.max(1, Number(searchParams.get("limit") || 20)));
    const skip = (page - 1) * limit;

    const filter: Record<string, unknown> = { deletedAt: null };
    if (status === "active" || status === "disabled") filter.accountStatus = status;
    if (role === "user" || role === "admin") {
      filter.role = role === "admin" ? { $in: ["admin", "superadmin"] } : "user";
    }
    if (q) {
      filter.$or = [
        { email: { $regex: q, $options: "i" } },
        { username: { $regex: q, $options: "i" } },
        { name: { $regex: q, $options: "i" } },
      ];
    }

    const [total, users] = await Promise.all([
      UserModel.countDocuments(filter),
      UserModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    ]);

    const ids = users.map((u) => u._id);
    const [wallets, subs] = await Promise.all([
      CreditWalletModel.find({ userId: { $in: ids } }).lean(),
      SubscriptionModel.find({
        userId: { $in: ids },
        status: "active",
        expiresAt: { $gt: new Date() },
      })
        .sort({ expiresAt: -1 })
        .lean(),
    ]);

    const walletMap = new Map(wallets.map((w) => [String(w.userId), w.balance]));
    const subMap = new Map<string, (typeof subs)[number]>();
    for (const sub of subs) {
      const key = String(sub.userId);
      if (!subMap.has(key)) subMap.set(key, sub);
    }

    return NextResponse.json({
      ok: true,
      requestId,
      page,
      limit,
      total,
      users: users.map((user) => {
        const sub = subMap.get(String(user._id));
        return {
          id: String(user._id),
          email: user.email,
          username: (user as { username?: string }).username || user.name,
          name: user.name,
          avatarUrl: (user as { avatarUrl?: string | null }).avatarUrl || null,
          role: normalizeStoredRole(user.role),
          accountStatus: (user as { accountStatus?: string }).accountStatus || "active",
          creditBalance: walletMap.get(String(user._id)) ?? 0,
          currentPlan: sub?.planSnapshot?.name || null,
          createdAt: user.createdAt,
          lastLoginAt: (user as { lastLoginAt?: Date | null }).lastLoginAt || null,
        };
      }),
    });
  } catch (error) {
    return toErrorResponse(error, requestId);
  }
}
