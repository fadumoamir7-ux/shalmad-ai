export const instant = false;

import { NextRequest, NextResponse } from "next/server";
import { Types } from "mongoose";

import { describeAdminAction } from "@/lib/admin-activity-labels";
import { requireAdmin } from "@/server/auth/session";
import { connectMongo } from "@/server/db/mongoose";
import { ContactSubmissionModel } from "@/server/db/models/contact";
import { GenerationModel } from "@/server/db/models/generation";
import { NotificationModel } from "@/server/db/models/notification";
import { PaymentModel } from "@/server/db/models/payment";
import { PlanModel } from "@/server/db/models/plan";
import { AdminActivityModel } from "@/server/db/models/settings";
import { SubscriptionModel } from "@/server/db/models/subscription";
import { UserModel } from "@/server/db/models/user";
import { toErrorResponse } from "@/server/errors/to-response";
import { createRequestId } from "@/server/logging";

function isObjectId(value?: string | null) {
  return Boolean(value && Types.ObjectId.isValid(value));
}

async function resolveTargetNames(
  rows: { targetType?: string | null; targetId?: string | null }[],
) {
  const idsByType: Record<string, string[]> = {};
  for (const row of rows) {
    const type = row.targetType || "";
    const id = row.targetId || "";
    if (!type || !id || !isObjectId(id)) continue;
    if (!idsByType[type]) idsByType[type] = [];
    idsByType[type].push(id);
  }

  const unique = (arr: string[]) => [...new Set(arr)];

  const [users, plans, payments, subscriptions, contacts, generations, notifications] =
    await Promise.all([
      idsByType.user?.length
        ? UserModel.find({ _id: { $in: unique(idsByType.user) } })
            .select("name username email")
            .lean()
        : [],
      idsByType.plan?.length
        ? PlanModel.find({ _id: { $in: unique(idsByType.plan) } })
            .select("name slug")
            .lean()
        : [],
      idsByType.payment?.length
        ? PaymentModel.find({ _id: { $in: unique(idsByType.payment) } })
            .select("transactionReference userId amount currency")
            .populate("userId", "name username email")
            .lean()
        : [],
      idsByType.subscription?.length
        ? SubscriptionModel.find({ _id: { $in: unique(idsByType.subscription) } })
            .select("userId planSnapshot")
            .populate("userId", "name username email")
            .lean()
        : [],
      idsByType.contact?.length
        ? ContactSubmissionModel.find({ _id: { $in: unique(idsByType.contact) } })
            .select("name email subject")
            .lean()
        : [],
      idsByType.generation?.length
        ? GenerationModel.find({ _id: { $in: unique(idsByType.generation) } })
            .select("type ownerId")
            .populate("ownerId", "name username email")
            .lean()
        : [],
      idsByType.notification?.length
        ? NotificationModel.find({ _id: { $in: unique(idsByType.notification) } })
            .select("title")
            .lean()
        : [],
    ]);

  const map = new Map<string, { label: string; sublabel?: string }>();

  for (const u of users) {
    map.set(`user:${u._id}`, {
      label: u.name || (u as { username?: string }).username || u.email,
      sublabel: u.email,
    });
  }
  for (const p of plans) {
    map.set(`plan:${p._id}`, {
      label: p.name,
      sublabel: p.slug,
    });
  }
  for (const p of payments) {
    const user = p.userId as { name?: string; username?: string; email?: string } | null;
    map.set(`payment:${p._id}`, {
      label: user?.name || user?.username || user?.email || "Payment",
      sublabel: p.transactionReference || undefined,
    });
  }
  for (const s of subscriptions) {
    const user = s.userId as { name?: string; username?: string; email?: string } | null;
    const planName = (s.planSnapshot as { name?: string } | undefined)?.name;
    map.set(`subscription:${s._id}`, {
      label: user?.name || user?.username || user?.email || "Subscription",
      sublabel: planName,
    });
  }
  for (const c of contacts) {
    map.set(`contact:${c._id}`, {
      label: c.name,
      sublabel: c.subject || c.email,
    });
  }
  for (const g of generations) {
    const owner = g.ownerId as { name?: string; username?: string; email?: string } | null;
    map.set(`generation:${g._id}`, {
      label: owner?.name || owner?.username || owner?.email || "Generation",
      sublabel: String(g.type || "content"),
    });
  }
  for (const n of notifications) {
    map.set(`notification:${n._id}`, {
      label: n.title || "Notification",
    });
  }

  map.set("platform_settings", { label: "Platform settings" });

  return map;
}

export async function GET(request: NextRequest) {
  const requestId = createRequestId();
  try {
    await requireAdmin();
    await connectMongo();

    const q = (request.nextUrl.searchParams.get("q") || "").trim();
    const category = (request.nextUrl.searchParams.get("category") || "").trim();
    const action = (request.nextUrl.searchParams.get("action") || "").trim();
    const page = Math.max(1, Number(request.nextUrl.searchParams.get("page") || 1));
    const limit = Math.min(100, Math.max(1, Number(request.nextUrl.searchParams.get("limit") || 20)));

    const filter: Record<string, unknown> = {};
    if (action) filter.action = action;
    if (q) {
      filter.$or = [
        { action: { $regex: q, $options: "i" } },
        { targetId: { $regex: q, $options: "i" } },
        { targetType: { $regex: q, $options: "i" } },
      ];
    }

    const [totalAll, recent24h, logsRaw, actionAgg] = await Promise.all([
      AdminActivityModel.countDocuments({}),
      AdminActivityModel.countDocuments({
        createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
      }),
      AdminActivityModel.find(filter)
        .sort({ createdAt: -1 })
        .limit(500)
        .populate("adminId", "email username name avatarUrl")
        .lean(),
      AdminActivityModel.aggregate([
        { $group: { _id: "$action", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 12 },
      ]),
    ]);

    const targetMap = await resolveTargetNames(logsRaw);

    let logs = logsRaw.map((row) => {
      const meta = describeAdminAction(String(row.action));
      const admin = row.adminId
        ? {
            email: (row.adminId as { email?: string }).email || "",
            name: (row.adminId as { name?: string }).name || "",
            username: (row.adminId as { username?: string }).username || "",
            avatarUrl: (row.adminId as { avatarUrl?: string | null }).avatarUrl || null,
          }
        : null;
      const username = admin?.username || admin?.name || "admin";
      const targetKey =
        row.targetType === "platform_settings"
          ? "platform_settings"
          : row.targetType && row.targetId
            ? `${row.targetType}:${row.targetId}`
            : "";
      const resolved = targetKey ? targetMap.get(targetKey) : null;

      return {
        id: String(row._id),
        action: row.action,
        actionDisplay: `${row.action} · @${username}`,
        label: meta.label,
        description: meta.description,
        tone: meta.tone,
        category: meta.category,
        targetType: row.targetType || null,
        targetId: row.targetId || null,
        targetName: resolved?.label || (row.targetType === "platform_settings" ? "Platform settings" : null),
        targetDetail: resolved?.sublabel || null,
        meta: row.meta || {},
        createdAt: row.createdAt,
        admin,
      };
    });

    if (category) {
      logs = logs.filter((row) => row.category === category);
    }

    if (q) {
      const needle = q.toLowerCase();
      logs = logs.filter(
        (row) =>
          row.action.toLowerCase().includes(needle) ||
          row.actionDisplay.toLowerCase().includes(needle) ||
          row.targetName?.toLowerCase().includes(needle) ||
          row.targetDetail?.toLowerCase().includes(needle) ||
          row.admin?.username?.toLowerCase().includes(needle) ||
          row.admin?.name?.toLowerCase().includes(needle) ||
          row.admin?.email?.toLowerCase().includes(needle),
      );
    }

    const total = logs.length;
    const pageLogs = logs.slice((page - 1) * limit, page * limit);
    const uniqueAdmins = new Set(
      logsRaw
        .map((row) =>
          row.adminId ? String((row.adminId as { _id?: unknown })._id || row.adminId) : "",
        )
        .filter(Boolean),
    ).size;

    return NextResponse.json({
      ok: true,
      requestId,
      total,
      page,
      limit,
      logs: pageLogs,
      stats: {
        total: totalAll,
        last24h: recent24h,
        uniqueAdmins,
        topActions: actionAgg.map((a) => ({
          action: a._id,
          label: describeAdminAction(String(a._id)).label,
          count: a.count,
        })),
      },
    });
  } catch (error) {
    return toErrorResponse(error, requestId);
  }
}
