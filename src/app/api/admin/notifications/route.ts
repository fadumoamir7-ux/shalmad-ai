export const instant = false;

import { NextRequest, NextResponse } from "next/server";

import { describeAdminAction } from "@/lib/admin-activity-labels";
import { requireAdmin } from "@/server/auth/session";
import { connectMongo } from "@/server/db/mongoose";
import { CreditTransactionModel } from "@/server/db/models/credits";
import { PaymentModel } from "@/server/db/models/payment";
import { AdminActivityModel } from "@/server/db/models/settings";
import { SubscriptionModel } from "@/server/db/models/subscription";
import { UserModel } from "@/server/db/models/user";
import { ContactSubmissionModel } from "@/server/db/models/contact";
import { toErrorResponse } from "@/server/errors/to-response";
import { createRequestId } from "@/server/logging";

type FeedTone = "info" | "success" | "warning" | "alert";

type FeedItem = {
  id: string;
  kind: string;
  title: string;
  description: string;
  tone: FeedTone;
  createdAt: Date | string;
  href?: string | null;
  actor?: {
    name?: string;
    email?: string;
    username?: string;
    avatarUrl?: string | null;
  } | null;
};

function userSnippet(u: {
  name?: string;
  email?: string;
  username?: string;
  avatarUrl?: string | null;
} | null) {
  if (!u) return null;
  return {
    name: u.name || "",
    email: u.email || "",
    username: u.username || "",
    avatarUrl: u.avatarUrl || null,
  };
}

export async function GET(request: NextRequest) {
  const requestId = createRequestId();
  try {
    await requireAdmin();
    await connectMongo();

    const kind = (request.nextUrl.searchParams.get("kind") || "").trim();
    const q = (request.nextUrl.searchParams.get("q") || "").trim().toLowerCase();
    const page = Math.max(1, Number(request.nextUrl.searchParams.get("page") || 1));
    const limit = Math.min(100, Math.max(1, Number(request.nextUrl.searchParams.get("limit") || 25)));

    const [
      payments,
      credits,
      subscriptions,
      users,
      contacts,
      adminActs,
    ] = await Promise.all([
      PaymentModel.find({})
        .sort({ submittedAt: -1 })
        .limit(40)
        .populate("userId", "email name username avatarUrl")
        .lean(),
      CreditTransactionModel.find({
        type: { $in: ["grant", "deduct", "adjust", "plan_grant"] },
      })
        .sort({ createdAt: -1 })
        .limit(40)
        .populate("userId", "email name username avatarUrl")
        .lean(),
      SubscriptionModel.find({})
        .sort({ createdAt: -1 })
        .limit(30)
        .populate("userId", "email name username avatarUrl")
        .lean(),
      UserModel.find({ deletedAt: null })
        .sort({ createdAt: -1 })
        .limit(30)
        .select("email name username avatarUrl createdAt")
        .lean(),
      ContactSubmissionModel.find({})
        .sort({ createdAt: -1 })
        .limit(30)
        .lean(),
      AdminActivityModel.find({})
        .sort({ createdAt: -1 })
        .limit(40)
        .populate("adminId", "email name username avatarUrl")
        .lean(),
    ]);

    const feed: FeedItem[] = [];

    for (const p of payments) {
      const user = userSnippet(
        p.userId as {
          name?: string;
          email?: string;
          username?: string;
          avatarUrl?: string | null;
        } | null,
      );
      const who = user?.name || user?.email || "A user";
      const status = String(p.status);
      feed.push({
        id: `payment-${p._id}`,
        kind: "payment",
        title:
          status === "pending"
            ? "New payment registered"
            : status === "approved"
              ? "Payment approved"
              : "Payment rejected",
        description: `${who} submitted a ${p.type} payment of ${Number(p.amount).toLocaleString()} ${p.currency}${
          p.transactionReference ? ` · ref ${p.transactionReference}` : ""
        }.`,
        tone: status === "approved" ? "success" : status === "rejected" ? "alert" : "warning",
        createdAt: p.submittedAt || p.createdAt,
        href: "/admin/payments",
        actor: user,
      });
    }

    for (const c of credits) {
      const user = userSnippet(
        c.userId as {
          name?: string;
          email?: string;
          username?: string;
          avatarUrl?: string | null;
        } | null,
      );
      const who = user?.name || user?.email || "A user";
      const amount = Math.abs(Number(c.amount));
      const added = Number(c.amount) >= 0;
      feed.push({
        id: `credit-${c._id}`,
        kind: "credit",
        title: added ? "Credits updated · added" : "Credits updated · deducted",
        description: `${who} wallet ${added ? "received" : "lost"} ${amount.toLocaleString()} credits${
          c.note ? ` · ${c.note}` : ""
        }.`,
        tone: added ? "success" : "warning",
        createdAt: c.createdAt,
        href: "/admin/credits",
        actor: user,
      });
    }

    for (const s of subscriptions) {
      const user = userSnippet(
        s.userId as {
          name?: string;
          email?: string;
          username?: string;
          avatarUrl?: string | null;
        } | null,
      );
      const who = user?.name || user?.email || "A user";
      const planName =
        (s.planSnapshot as { name?: string } | undefined)?.name || "a plan";
      feed.push({
        id: `subscription-${s._id}`,
        kind: "subscription",
        title: "Subscription activity",
        description: `${who} · ${planName} · status ${s.status}.`,
        tone: s.status === "active" ? "success" : "info",
        createdAt: s.createdAt,
        href: `/admin/subscriptions/${String(s._id)}`,
        actor: user,
      });
    }

    for (const u of users) {
      feed.push({
        id: `user-${u._id}`,
        kind: "user",
        title: "New user registered",
        description: `${u.name || u.username || u.email} joined the platform.`,
        tone: "info",
        createdAt: u.createdAt,
        href: `/admin/users/${String(u._id)}`,
        actor: userSnippet(u),
      });
    }

    for (const c of contacts) {
      feed.push({
        id: `contact-${c._id}`,
        kind: "contact",
        title: "New contact message",
        description: `${c.name} · ${c.subject}`,
        tone: c.status === "new" ? "warning" : "info",
        createdAt: c.createdAt,
        href: "/admin/contacts",
        actor: { name: c.name, email: c.email, username: "", avatarUrl: null },
      });
    }

    for (const a of adminActs) {
      const meta = describeAdminAction(String(a.action));
      const admin = userSnippet(
        a.adminId as {
          name?: string;
          email?: string;
          username?: string;
          avatarUrl?: string | null;
        } | null,
      );
      feed.push({
        id: `admin-${a._id}`,
        kind: "admin",
        title: meta.label,
        description: meta.description,
        tone:
          meta.tone === "danger"
            ? "alert"
            : meta.tone === "warning"
              ? "warning"
              : meta.tone === "success"
                ? "success"
                : "info",
        createdAt: a.createdAt,
        href: "/admin/activity",
        actor: admin,
      });
    }

    feed.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );

    let filtered = feed;
    if (kind) filtered = filtered.filter((item) => item.kind === kind);
    if (q) {
      filtered = filtered.filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          item.actor?.email?.toLowerCase().includes(q) ||
          item.actor?.name?.toLowerCase().includes(q),
      );
    }

    const total = filtered.length;
    const items = filtered.slice((page - 1) * limit, page * limit);

    const stats = {
      total: feed.length,
      payments: feed.filter((i) => i.kind === "payment").length,
      credits: feed.filter((i) => i.kind === "credit").length,
      users: feed.filter((i) => i.kind === "user").length,
      contacts: feed.filter((i) => i.kind === "contact").length,
    };

    return NextResponse.json({
      ok: true,
      requestId,
      total,
      page,
      limit,
      items,
      stats,
    });
  } catch (error) {
    return toErrorResponse(error, requestId);
  }
}
