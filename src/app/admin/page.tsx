import Link from "next/link";
import {
  Activity,
  ArrowUpRight,
  CreditCard,
  ImageIcon,
  Layers,
  Receipt,
  Users,
} from "lucide-react";

import { AdminPageHeader } from "@/components/superadmin/admin-page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { requireAdmin } from "@/server/auth/session";
import { connectMongo } from "@/server/db/mongoose";
import { CreditTransactionModel } from "@/server/db/models/credits";
import { PaymentModel } from "@/server/db/models/payment";
import { PlanModel } from "@/server/db/models/plan";
import { SubscriptionModel } from "@/server/db/models/subscription";
import { UserModel } from "@/server/db/models/user";

export const instant = false;

export const metadata = { title: "Dashboard" };

const STAT_TONES = [
  {
    key: "slate",
    border: "border-l-slate-400",
    glow: "from-slate-300/40",
    label: "text-slate-500",
  },
  {
    key: "blue",
    border: "border-l-sky-500",
    glow: "from-sky-300/45",
    label: "text-sky-600",
  },
  {
    key: "emerald",
    border: "border-l-emerald-500",
    glow: "from-emerald-300/45",
    label: "text-emerald-600",
  },
  {
    key: "violet",
    border: "border-l-violet-500",
    glow: "from-violet-300/45",
    label: "text-violet-600",
  },
  {
    key: "amber",
    border: "border-l-amber-500",
    glow: "from-amber-300/50",
    label: "text-amber-600",
  },
] as const;

const QUICK_ACTIONS = [
  {
    href: "/admin/users",
    title: "Users",
    description: "Browse and manage accounts",
    icon: Users,
  },
  {
    href: "/admin/plans",
    title: "Plans",
    description: "Create and publish pricing plans",
    icon: Layers,
  },
  {
    href: "/admin/payments",
    title: "Payments",
    description: "Review and approve submissions",
    icon: Receipt,
  },
  {
    href: "/admin/content",
    title: "Content",
    description: "Generated images and videos",
    icon: ImageIcon,
  },
  {
    href: "/admin/activity",
    title: "Audit logs",
    description: "Review administrative activity",
    icon: Activity,
  },
  {
    href: "/admin/subscriptions",
    title: "Subscriptions",
    description: "Active billing relationships",
    icon: CreditCard,
  },
];

export default async function AdminOverviewPage() {
  await requireAdmin();
  await connectMongo();

  const now = new Date();
  const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  const [
    totalUsers,
    adminUsers,
    activeUsers,
    newRegistrations,
    pendingPayments,
    activePlans,
    activeSubscriptions,
    creditIssuedAgg,
    recentUsers,
    recentPayments,
  ] = await Promise.all([
    UserModel.countDocuments({ deletedAt: null }),
    UserModel.countDocuments({ deletedAt: null, role: "admin" }),
    UserModel.countDocuments({ deletedAt: null, accountStatus: "active", role: "user" }),
    UserModel.countDocuments({ deletedAt: null, createdAt: { $gte: weekAgo } }),
    PaymentModel.countDocuments({ status: "pending" }),
    PlanModel.countDocuments({ status: "active" }),
    SubscriptionModel.countDocuments({ status: "active", expiresAt: { $gt: now } }),
    CreditTransactionModel.aggregate([
      {
        $match: {
          amount: { $gt: 0 },
          type: { $in: ["grant", "plan_grant", "adjust", "refund"] },
        },
      },
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ]),
    UserModel.find({ deletedAt: null }).sort({ createdAt: -1 }).limit(6).lean(),
    PaymentModel.find({})
      .sort({ submittedAt: -1 })
      .limit(6)
      .populate("userId", "email name username")
      .lean(),
  ]);

  const creditsIssued = creditIssuedAgg[0]?.total ?? 0;

  const stats = [
    {
      label: "Users",
      value: totalUsers,
      hint: "Total accounts on the platform.",
    },
    {
      label: "Admins",
      value: adminUsers,
      hint: "Ops console administrators.",
    },
    {
      label: "Active users",
      value: activeUsers,
      hint: "Enabled customer accounts.",
    },
    {
      label: "New (7d)",
      value: newRegistrations,
      hint: "Registrations in the last week.",
    },
    {
      label: "Pending pay",
      value: pendingPayments,
      hint: "Payments waiting for review.",
    },
  ];

  const pulse = [
    { label: "Pending payments", value: pendingPayments },
    { label: "Active plans", value: activePlans },
    { label: "Active subscriptions", value: activeSubscriptions },
    { label: "Credits issued", value: Number(creditsIssued).toLocaleString() },
  ];

  return (
    <div className="grid gap-7">
      <AdminPageHeader
        title="Dashboard"
        description="Live platform snapshot — accounts, billing, and content operations."
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {stats.map((stat, index) => {
          const tone = STAT_TONES[index % STAT_TONES.length];
          return (
            <div
              key={stat.label}
              className={cn(
                "relative overflow-hidden rounded-2xl border border-border/80 border-l-4 bg-card p-4 shadow-sm",
                tone.border,
              )}
            >
              <div
                className={cn(
                  "pointer-events-none absolute -right-6 -top-8 size-28 rounded-full bg-gradient-to-br to-transparent blur-2xl",
                  tone.glow,
                )}
              />
              <div className={cn("text-[12px] font-medium", tone.label)}>{stat.label}</div>
              <div className="mt-2 text-[2rem] font-semibold leading-none tracking-tight tabular-nums text-slate-900">
                {stat.value}
              </div>
              <p className="mt-2 text-[12px] leading-snug text-muted-foreground">{stat.hint}</p>
            </div>
          );
        })}
      </div>

      <Card className="overflow-hidden border-border/80 shadow-sm">
        <CardContent className="grid gap-3 p-3 sm:grid-cols-2 xl:grid-cols-4 xl:gap-0 xl:divide-x xl:divide-border/70 xl:p-0">
          {pulse.map((item) => (
            <div
              key={item.label}
              className="flex items-center justify-between gap-3 rounded-xl bg-slate-50/80 px-4 py-3 xl:rounded-none xl:bg-transparent"
            >
              <span className="text-[13px] text-muted-foreground">{item.label}</span>
              <span className="rounded-full bg-white px-3 py-1 text-[13px] font-semibold tabular-nums text-slate-900 shadow-sm ring-1 ring-slate-200/80">
                {item.value}
              </span>
            </div>
          ))}
        </CardContent>
      </Card>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {QUICK_ACTIONS.map((action) => {
          const Icon = action.icon;
          return (
            <Link
              key={action.href}
              href={action.href}
              className="group flex items-center gap-3 rounded-2xl border border-border/80 bg-card p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md"
            >
              <div className="grid size-10 place-items-center rounded-xl bg-slate-100 text-slate-700 transition-colors group-hover:bg-slate-900 group-hover:text-white">
                <Icon className="size-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[14px] font-medium text-slate-900">{action.title}</div>
                <div className="truncate text-[12.5px] text-muted-foreground">
                  {action.description}
                </div>
              </div>
              <ArrowUpRight className="size-4 text-slate-400 transition-colors group-hover:text-slate-900" />
            </Link>
          );
        })}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="border-border/80 shadow-sm">
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <CardTitle className="text-[15px]">Recent registrations</CardTitle>
            <Link
              href="/admin/users"
              className="text-[12.5px] font-medium text-slate-500 hover:text-slate-900"
            >
              View users
            </Link>
          </CardHeader>
          <CardContent className="grid gap-2">
            {recentUsers.length === 0 ? (
              <div className="grid place-items-center px-5 py-10 text-center text-sm text-muted-foreground">
                No users yet.
              </div>
            ) : (
              recentUsers.map((user) => (
                <Link
                  key={String(user._id)}
                  href={`/admin/users/${String(user._id)}`}
                  className="flex items-center justify-between rounded-xl border border-border/70 px-3 py-2.5 transition-colors hover:bg-slate-50"
                >
                  <div className="min-w-0">
                    <div className="truncate text-[13.5px] font-medium">
                      {(user as { username?: string }).username || user.name}
                    </div>
                    <div className="truncate text-[12px] text-muted-foreground">{user.email}</div>
                  </div>
                  <span className="text-[11.5px] text-muted-foreground">
                    {new Date(user.createdAt).toLocaleDateString()}
                  </span>
                </Link>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="border-border/80 shadow-sm">
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <CardTitle className="text-[15px]">Recent payments</CardTitle>
            <Link
              href="/admin/payments"
              className="text-[12.5px] font-medium text-slate-500 hover:text-slate-900"
            >
              View payments
            </Link>
          </CardHeader>
          <CardContent className="grid gap-2">
            {recentPayments.length === 0 ? (
              <div className="grid place-items-center px-5 py-10 text-center text-sm text-muted-foreground">
                No payments yet.
              </div>
            ) : (
              recentPayments.map((payment) => {
                const user = payment.userId as { email?: string; name?: string } | null;
                return (
                  <div
                    key={String(payment._id)}
                    className="flex items-center justify-between rounded-xl border border-border/70 px-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-[13.5px] font-medium">
                        {user?.email || "Unknown user"}
                      </div>
                      <div className="text-[12px] text-muted-foreground">
                        {payment.currency} {payment.amount} · {payment.transactionReference}
                      </div>
                    </div>
                    <Badge
                      variant={
                        payment.status === "approved"
                          ? "success"
                          : payment.status === "rejected"
                            ? "danger"
                            : "warning"
                      }
                    >
                      {payment.status}
                    </Badge>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
