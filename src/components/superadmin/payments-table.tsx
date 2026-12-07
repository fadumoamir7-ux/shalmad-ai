"use client";

import {
  Banknote,
  CheckCircle2,
  CircleX,
  Clock3,
  Receipt,
  Search,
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
  totalPayments: number;
  pendingPayments: number;
  approvedPayments: number;
  rejectedPayments: number;
  approvedRevenue: number;
};

type PaymentRow = {
  _id: string;
  type: string;
  amount: number;
  currency: string;
  method?: string;
  transactionReference: string;
  payerInfo?: string;
  status: string;
  submittedAt: string;
  verifiedAt?: string | null;
  creditsGranted?: number;
  creditPackageLabel?: string | null;
  userId?: {
    email?: string;
    name?: string;
    username?: string;
    avatarUrl?: string | null;
  } | null;
  planId?: { name?: string; slug?: string } | null;
  verifiedBy?: { email?: string; username?: string } | null;
};

function statusBadge(status: string) {
  if (status === "approved") return <Badge variant="success">Approved</Badge>;
  if (status === "pending") return <Badge variant="warning">Pending</Badge>;
  if (status === "rejected") return <Badge variant="danger">Rejected</Badge>;
  return <Badge variant="secondary">{status}</Badge>;
}

function typeBadge(type: string) {
  if (type === "subscription") {
    return (
      <span className="inline-flex items-center rounded-full bg-sky-50 px-2.5 py-0.5 text-[11px] font-medium uppercase tracking-wide text-sky-700 ring-1 ring-sky-100">
        Subscription
      </span>
    );
  }
  if (type === "credits") {
    return (
      <span className="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-medium uppercase tracking-wide text-amber-700 ring-1 ring-amber-100">
        Credits
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium uppercase tracking-wide text-slate-600 ring-1 ring-slate-200">
      {type}
    </span>
  );
}

export function PaymentsTable() {
  const [rows, setRows] = useState<PaymentRow[]>([]);
  const [plans, setPlans] = useState<PlanOption[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [type, setType] = useState("");
  const [planId, setPlanId] = useState("");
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
      if (type) params.set("type", type);
      if (planId) params.set("planId", planId);
      const res = await fetch(`/api/admin/payments?${params}`);
      const data = await res.json();
      if (!res.ok || !data.ok) {
        toast.error(data.error?.message || "Could not load payments.");
        return;
      }
      setRows(data.payments || []);
      setPlans(data.plans || []);
      setStats(data.stats || null);
      setTotal(data.total || 0);
    } catch {
      toast.error("Could not load payments.");
    } finally {
      setLoading(false);
    }
  }, [page, q, status, type, planId]);

  useEffect(() => {
    const t = setTimeout(() => void load(), q ? 250 : 0);
    return () => clearTimeout(t);
  }, [load, q]);

  const pages = Math.max(1, Math.ceil(total / 20));

  const cards = [
    {
      label: "Total payments",
      value: stats?.totalPayments ?? 0,
      icon: Receipt,
      tone: "border-l-slate-400 from-slate-300/40 text-slate-600",
    },
    {
      label: "Pending review",
      value: stats?.pendingPayments ?? 0,
      icon: Clock3,
      tone: "border-l-amber-500 from-amber-300/50 text-amber-600",
    },
    {
      label: "Approved",
      value: stats?.approvedPayments ?? 0,
      icon: CheckCircle2,
      tone: "border-l-emerald-500 from-emerald-300/45 text-emerald-600",
    },
    {
      label: "Rejected",
      value: stats?.rejectedPayments ?? 0,
      icon: CircleX,
      tone: "border-l-red-400 from-red-300/40 text-red-600",
    },
    {
      label: "Approved revenue",
      value: `$${(stats?.approvedRevenue ?? 0).toLocaleString()}`,
      icon: Banknote,
      tone: "border-l-[var(--accent,#ef5a2a)] from-orange-300/40 text-[var(--accent,#ef5a2a)]",
    },
  ];

  return (
    <div className="grid gap-6">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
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
                  <div className="mt-2 text-[1.7rem] font-semibold leading-none tracking-tight tabular-nums text-slate-900">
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
            placeholder="Search user, reference, payer…"
            className="h-10 w-[min(300px,70vw)] rounded-full border-slate-200 bg-white pl-9"
          />
        </div>
        <select
          className="h-10 rounded-full border border-slate-200 bg-white px-3 text-[13px]"
          value={status}
          onChange={(e) => {
            setPage(1);
            setStatus(e.target.value);
          }}
        >
          <option value="">All statuses</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
        <select
          className="h-10 rounded-full border border-slate-200 bg-white px-3 text-[13px]"
          value={type}
          onChange={(e) => {
            setPage(1);
            setType(e.target.value);
          }}
        >
          <option value="">All types</option>
          <option value="subscription">Subscription</option>
          <option value="credits">Credits</option>
          <option value="other">Other</option>
        </select>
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
      </div>

      <div className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-sm">
        {loading ? (
          <div className="grid gap-2 p-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-14 w-full" />
            ))}
          </div>
        ) : rows.length === 0 ? (
          <div className="grid place-items-center gap-2 px-6 py-16 text-center">
            <div className="grid size-12 place-items-center rounded-full bg-slate-100 text-slate-500">
              <Receipt className="size-5" />
            </div>
            <div className="text-[15px] font-medium text-slate-900">No payments found</div>
            <p className="max-w-sm text-[13.5px] text-muted-foreground">
              Payment submissions for subscribed plans and credit packs will appear here.
            </p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="bg-muted-bg">User</TableHead>
                <TableHead className="bg-muted-bg">Type</TableHead>
                <TableHead className="bg-muted-bg">Plan / package</TableHead>
                <TableHead className="bg-muted-bg">Amount</TableHead>
                <TableHead className="bg-muted-bg">Reference</TableHead>
                <TableHead className="bg-muted-bg">Method</TableHead>
                <TableHead className="bg-muted-bg">Submitted</TableHead>
                <TableHead className="bg-muted-bg">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => {
                const user = row.userId;
                const name = user?.name || user?.username || "User";
                const email = user?.email || "—";
                const initials = name.slice(0, 2).toUpperCase();
                const planLabel =
                  row.planId?.name ||
                  row.creditPackageLabel ||
                  (row.type === "subscription" ? "Subscription" : "—");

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
                    <TableCell>{typeBadge(row.type)}</TableCell>
                    <TableCell>
                      <div className="min-w-0">
                        <div className="truncate font-medium text-slate-900">{planLabel}</div>
                        {row.creditsGranted ? (
                          <div className="text-[12px] text-muted-foreground tabular-nums">
                            {row.creditsGranted.toLocaleString()} credits granted
                          </div>
                        ) : null}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="font-semibold tabular-nums text-slate-900">
                        {row.currency} {Number(row.amount).toLocaleString()}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="max-w-[160px]">
                        <div className="truncate font-mono text-[12.5px] text-slate-800">
                          {row.transactionReference}
                        </div>
                        {row.payerInfo ? (
                          <div className="truncate text-[11.5px] text-muted-foreground">
                            {row.payerInfo}
                          </div>
                        ) : null}
                      </div>
                    </TableCell>
                    <TableCell className="capitalize text-slate-700">
                      {row.method || "—"}
                    </TableCell>
                    <TableCell>
                      <div className="text-[13px] text-slate-800">
                        {new Date(row.submittedAt).toLocaleDateString()}
                      </div>
                      <div className="text-[11.5px] text-muted-foreground">
                        {new Date(row.submittedAt).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="grid gap-1">
                        {statusBadge(row.status)}
                        {row.verifiedBy?.username || row.verifiedBy?.email ? (
                          <span className="text-[11px] text-muted-foreground">
                            by {row.verifiedBy.username || row.verifiedBy.email}
                          </span>
                        ) : null}
                      </div>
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
          {total} payment{total === 1 ? "" : "s"}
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
