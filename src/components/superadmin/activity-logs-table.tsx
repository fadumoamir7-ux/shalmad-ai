"use client";

import {
  Activity,
  Clock3,
  Search,
  Shield,
  Sparkles,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

import { ACTIVITY_CATEGORIES } from "@/lib/admin-activity-labels";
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

type LogRow = {
  id: string;
  action: string;
  actionDisplay: string;
  label: string;
  description: string;
  tone: string;
  category: string;
  targetType?: string | null;
  targetId?: string | null;
  targetName?: string | null;
  targetDetail?: string | null;
  meta?: Record<string, unknown>;
  createdAt: string;
  admin?: {
    email?: string;
    name?: string;
    username?: string;
    avatarUrl?: string | null;
  } | null;
};

type Stats = {
  total: number;
  last24h: number;
  uniqueAdmins: number;
  topActions: { action: string; label: string; count: number }[];
};

function toneBadge(tone: string) {
  if (tone === "success") return <Badge variant="success">Success</Badge>;
  if (tone === "warning") return <Badge variant="warning">Warning</Badge>;
  if (tone === "danger") return <Badge variant="danger">Critical</Badge>;
  if (tone === "info") return <Badge variant="secondary">Info</Badge>;
  return <Badge variant="outline">Neutral</Badge>;
}

function formatWhen(value: string) {
  return new Date(value).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function metaPreview(meta?: Record<string, unknown>) {
  if (!meta || Object.keys(meta).length === 0) return "—";
  const entries = Object.entries(meta).slice(0, 3);
  return entries
    .map(([k, v]) => `${k}: ${typeof v === "object" ? JSON.stringify(v) : String(v)}`)
    .join(" · ");
}

export function ActivityLogsTable() {
  const [rows, setRows] = useState<LogRow[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" });
      if (q.trim()) params.set("q", q.trim());
      if (category) params.set("category", category);
      const res = await fetch(`/api/admin/activity?${params}`);
      const data = await res.json();
      if (!res.ok || !data.ok) {
        toast.error(data.error?.message || "Could not load activity.");
        return;
      }
      setRows(data.logs || []);
      setStats(data.stats || null);
      setTotal(data.total || 0);
    } catch {
      toast.error("Could not load activity.");
    } finally {
      setLoading(false);
    }
  }, [page, q, category]);

  useEffect(() => {
    const t = setTimeout(() => void load(), q ? 250 : 0);
    return () => clearTimeout(t);
  }, [load, q]);

  const pages = Math.max(1, Math.ceil(total / 20));

  const cards = [
    {
      label: "Total events",
      value: stats?.total ?? 0,
      icon: Activity,
      tone: "border-l-slate-400",
    },
    {
      label: "Last 24 hours",
      value: stats?.last24h ?? 0,
      icon: Clock3,
      tone: "border-l-sky-500",
    },
    {
      label: "Admins involved",
      value: stats?.uniqueAdmins ?? 0,
      icon: Shield,
      tone: "border-l-emerald-500",
    },
    {
      label: "Top action",
      value: stats?.topActions?.[0]?.label || "—",
      icon: Sparkles,
      tone: "border-l-amber-500",
      isText: true,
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
                "rounded-2xl border border-border/80 border-l-4 bg-card p-4 shadow-sm",
                card.tone,
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-[12px] font-medium text-slate-500">{card.label}</div>
                  <div
                    className={cn(
                      "mt-2 font-semibold tracking-tight text-slate-900",
                      card.isText ? "text-[1.05rem] leading-snug" : "text-[1.7rem] leading-none tabular-nums",
                    )}
                  >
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
            placeholder="Search action, target…"
            className="h-10 w-[min(280px,70vw)] rounded-full border-slate-200 bg-white pl-9"
          />
        </div>
        <select
          className="h-10 rounded-full border border-slate-200 bg-white px-3 text-[13px]"
          value={category}
          onChange={(e) => {
            setPage(1);
            setCategory(e.target.value);
          }}
        >
          {ACTIVITY_CATEGORIES.map((opt) => (
            <option key={opt.value || "all"} value={opt.value}>
              {opt.label}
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
              <Activity className="size-5" />
            </div>
            <div className="text-[15px] font-medium text-slate-900">No audit events yet</div>
            <p className="max-w-sm text-[13.5px] text-muted-foreground">
              Admin actions across users, credits, payments, and settings appear here.
            </p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="bg-muted-bg">Action</TableHead>
                <TableHead className="bg-muted-bg">Admin</TableHead>
                <TableHead className="bg-muted-bg">Target</TableHead>
                <TableHead className="bg-muted-bg">Details</TableHead>
                <TableHead className="bg-muted-bg">When</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => {
                const adminName = row.admin?.name || row.admin?.username || "Admin";
                const username = row.admin?.username || row.admin?.name || "admin";
                return (
                  <TableRow key={row.id}>
                    <TableCell>
                      <div className="grid gap-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-medium text-slate-900">
                            {row.actionDisplay || `${row.action} · @${username}`}
                          </span>
                          {toneBadge(row.tone)}
                        </div>
                        <div className="text-[12.5px] text-muted-foreground">{row.label}</div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2.5">
                        <Avatar className="size-8">
                          {row.admin?.avatarUrl ? (
                            <AvatarImage src={row.admin.avatarUrl} alt={adminName} />
                          ) : null}
                          <AvatarFallback className="bg-slate-900 text-[10px] text-white">
                            {adminName.slice(0, 2).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <div className="truncate text-[13px] font-medium text-slate-900">
                            @{username}
                          </div>
                          <div className="truncate text-[12px] text-muted-foreground">
                            {row.admin?.email || "—"}
                          </div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="text-[13px] font-medium text-slate-900">
                        {row.targetName || "—"}
                      </div>
                      <div className="max-w-[180px] truncate text-[12px] text-muted-foreground">
                        {row.targetDetail || row.targetType || ""}
                      </div>
                    </TableCell>
                    <TableCell className="max-w-[220px]">
                      <div className="truncate text-[12.5px] text-slate-600">
                        {metaPreview(row.meta)}
                      </div>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-[13px] text-slate-600">
                      {formatWhen(row.createdAt)}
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
          {total} event{total === 1 ? "" : "s"}
        </span>
        <div className="flex gap-2">
          <Button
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
