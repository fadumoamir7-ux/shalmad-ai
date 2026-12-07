"use client";

import Link from "next/link";
import {
  CheckCircle2,
  Clock3,
  Layers,
  Search,
  Settings2,
  Wallet,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

type PlanOption = { _id: string; name: string; slug: string };
type Stats = {
  totalSubscriptions: number;
  activeSubscriptions: number;
  expiredSubscriptions: number;
  monthlyRevenue: number;
};

type SubRow = {
  _id: string;
  amount: number;
  currency: string;
  billingPeriod: string;
  status: string;
  startsAt: string;
  expiresAt: string;
  planSnapshot?: { name?: string };
  userId?: {
    _id?: string;
    email?: string;
    name?: string;
    username?: string;
    avatarUrl?: string | null;
  } | null;
  planId?: { name?: string; slug?: string } | null;
};

function statusBadge(status: string) {
  if (status === "active") return <Badge variant="success">Active</Badge>;
  if (status === "expired") return <Badge variant="warning">Expired</Badge>;
  if (status === "cancelled" || status === "suspended") {
    return <Badge variant="danger">{status}</Badge>;
  }
  return <Badge variant="secondary">{status}</Badge>;
}

export function SubscriptionsTable() {
  const [rows, setRows] = useState<SubRow[]>([]);
  const [plans, setPlans] = useState<PlanOption[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [planId, setPlanId] = useState("");
  const [billingPeriod, setBillingPeriod] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "20",
      });
      if (q.trim()) params.set("q", q.trim());
      if (status) params.set("status", status);
      if (planId) params.set("planId", planId);
      if (billingPeriod) params.set("billingPeriod", billingPeriod);
      const res = await fetch(`/api/admin/subscriptions?${params}`);
      const data = await res.json();
      if (!res.ok || !data.ok) {
        toast.error(data.error?.message || "Could not load subscriptions.");
        return;
      }
      setRows(data.subscriptions || []);
      setPlans(data.plans || []);
      setStats(data.stats || null);
      setTotal(data.total || 0);
    } catch {
      toast.error("Could not load subscriptions.");
    } finally {
      setLoading(false);
    }
  }, [page, q, status, planId, billingPeriod]);

  useEffect(() => {
    const t = setTimeout(() => void load(), q ? 250 : 0);
    return () => clearTimeout(t);
  }, [load, q]);

  const pages = Math.max(1, Math.ceil(total / 20));

  const cards = [
    {
      label: "Total subscriptions",
      value: stats?.totalSubscriptions ?? 0,
      icon: Layers,
      tone: "border-l-slate-400 from-slate-300/40 text-slate-600",
    },
    {
      label: "Active subscriptions",
      value: stats?.activeSubscriptions ?? 0,
      icon: CheckCircle2,
      tone: "border-l-emerald-500 from-emerald-300/45 text-emerald-600",
    },
    {
      label: "Expired subscriptions",
      value: stats?.expiredSubscriptions ?? 0,
      icon: Clock3,
      tone: "border-l-amber-500 from-amber-300/50 text-amber-600",
    },
    {
      label: "Monthly revenue",
      value: `$${(stats?.monthlyRevenue ?? 0).toLocaleString()}`,
      icon: Wallet,
      tone: "border-l-[var(--accent,#ef5a2a)] from-orange-300/40 text-[var(--accent,#ef5a2a)]",
    },
  ];

  return (
    <div className="grid gap-6">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className={cn(
                "relative overflow-hidden rounded-2xl border border-border/80 border-l-4 bg-card p-4 shadow-sm",
                card.tone.split(" ")[0],
              )}
            >
              <div
                className={cn(
                  "pointer-events-none absolute -right-6 -top-8 size-28 rounded-full bg-gradient-to-br to-transparent blur-2xl",
                  card.tone.split(" ")[1],
                )}
              />
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className={cn("text-[12px] font-medium", card.tone.split(" ")[2])}>
                    {card.label}
                  </div>
                  <div className="mt-2 text-[1.75rem] font-semibold leading-none tracking-tight tabular-nums text-slate-900">
                    {card.value}
                  </div>
                </div>
                <span className="grid size-9 place-items-center rounded-xl bg-slate-100 text-slate-600">
                  <Icon className="size-4" />
                </span>
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <Input
            value={q}
            onChange={(e) => {
              setPage(1);
              setQ(e.target.value);
            }}
            placeholder="Search user, email, plan…"
            className="h-10 w-[min(300px,70vw)] rounded-full border-slate-200 bg-white pl-9"
          />
        </div>
        <select
          className="h-10 rounded-full border border-slate-200 bg-white px-3 text-[13px]"
          value={planId}
          onChange={(e) => {
            setPage(1);
            setPlanId(e.target.value);
          }}
        >
          <option value="">All plans</option>
          {plans.map((plan) => (
            <option key={plan._id} value={plan._id}>
              {plan.name}
            </option>
          ))}
        </select>
        <select
          className="h-10 rounded-full border border-slate-200 bg-white px-3 text-[13px]"
          value={status}
          onChange={(e) => {
            setPage(1);
            setStatus(e.target.value);
          }}
        >
          <option value="">All statuses</option>
          <option value="active">Active</option>
          <option value="expired">Expired</option>
          <option value="pending">Pending</option>
          <option value="cancelled">Cancelled</option>
          <option value="suspended">Suspended</option>
        </select>
        <select
          className="h-10 rounded-full border border-slate-200 bg-white px-3 text-[13px]"
          value={billingPeriod}
          onChange={(e) => {
            setPage(1);
            setBillingPeriod(e.target.value);
          }}
        >
          <option value="">All billing</option>
          <option value="monthly">Monthly</option>
          <option value="yearly">Yearly</option>
        </select>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-sm">
        {loading ? (
          <div className="grid gap-2 p-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-14 w-full" />
            ))}
          </div>
        ) : rows.length === 0 ? (
          <div className="grid place-items-center px-6 py-16 text-center text-sm text-muted-foreground">
            No subscriptions match your filters.
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="bg-muted-bg">User</TableHead>
                <TableHead className="bg-muted-bg">Plan</TableHead>
                <TableHead className="bg-muted-bg">Amount</TableHead>
                <TableHead className="bg-muted-bg">Billing</TableHead>
                <TableHead className="bg-muted-bg">Start</TableHead>
                <TableHead className="bg-muted-bg">Expiry</TableHead>
                <TableHead className="bg-muted-bg">Status</TableHead>
                <TableHead className="bg-muted-bg" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => {
                const user = row.userId;
                const name = user?.name || user?.username || "User";
                const email = user?.email || "—";
                const initials = name.slice(0, 2).toUpperCase();
                const planName =
                  row.planSnapshot?.name || row.planId?.name || "Plan";
                return (
                  <TableRow key={row._id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar className="size-9">
                          {user?.avatarUrl ? (
                            <AvatarImage src={user.avatarUrl} alt={name} />
                          ) : null}
                          <AvatarFallback className="bg-slate-900 text-[11px] text-white">
                            {initials}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <div className="truncate font-medium text-slate-900">{name}</div>
                          <div className="truncate text-xs text-muted-foreground">{email}</div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>{planName}</TableCell>
                    <TableCell className="tabular-nums">
                      {row.currency} {row.amount}
                    </TableCell>
                    <TableCell className="capitalize">{row.billingPeriod}</TableCell>
                    <TableCell>{new Date(row.startsAt).toLocaleDateString()}</TableCell>
                    <TableCell>{new Date(row.expiresAt).toLocaleDateString()}</TableCell>
                    <TableCell>{statusBadge(row.status)}</TableCell>
                    <TableCell>
                      <Button variant="outline" size="icon" className="size-9" asChild>
                        <Link
                          href={`/admin/subscriptions/${row._id}`}
                          aria-label={`Manage subscription for ${email}`}
                        >
                          <Settings2 className="size-4" />
                        </Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </div>

      <div className="flex items-center justify-between text-[13px] text-muted-foreground">
        <span>
          {total} subscription{total === 1 ? "" : "s"}
        </span>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
          >
            Previous
          </Button>
          <span className="px-2 py-1.5">
            {page} / {pages}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={page >= pages}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </Button>
        </div>
      </div>
    </div>
  );
}
