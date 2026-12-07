"use client";

import {
  Bell,
  Coins,
  CreditCard,
  Mail,
  Search,
  UserPlus,
} from "lucide-react";
import Link from "next/link";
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

type FeedItem = {
  id: string;
  kind: string;
  title: string;
  description: string;
  tone: string;
  createdAt: string;
  href?: string | null;
  actor?: {
    name?: string;
    email?: string;
    username?: string;
    avatarUrl?: string | null;
  } | null;
};

type Stats = {
  total: number;
  payments: number;
  credits: number;
  users: number;
  contacts: number;
};

function toneBadge(tone: string) {
  if (tone === "success") return <Badge variant="success">Success</Badge>;
  if (tone === "warning") return <Badge variant="warning">Attention</Badge>;
  if (tone === "alert") return <Badge variant="danger">Alert</Badge>;
  return <Badge variant="secondary">Info</Badge>;
}

function kindIcon(kind: string) {
  if (kind === "payment") return CreditCard;
  if (kind === "credit") return Coins;
  if (kind === "user") return UserPlus;
  if (kind === "contact") return Mail;
  return Bell;
}

function formatWhen(value: string) {
  return new Date(value).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export function NotificationsTable() {
  const [rows, setRows] = useState<FeedItem[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [kind, setKind] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: "25" });
      if (q.trim()) params.set("q", q.trim());
      if (kind) params.set("kind", kind);
      const res = await fetch(`/api/admin/notifications?${params}`);
      const data = await res.json();
      if (!res.ok || !data.ok) {
        toast.error(data.error?.message || "Could not load notifications.");
        return;
      }
      setRows(data.items || []);
      setStats(data.stats || null);
      setTotal(data.total || 0);
    } catch {
      toast.error("Could not load notifications.");
    } finally {
      setLoading(false);
    }
  }, [page, q, kind]);

  useEffect(() => {
    const t = setTimeout(() => void load(), q ? 250 : 0);
    return () => clearTimeout(t);
  }, [load, q]);

  const pages = Math.max(1, Math.ceil(total / 25));

  const cards = [
    { label: "Feed events", value: stats?.total ?? 0, icon: Bell, tone: "border-l-slate-400" },
    { label: "Payments", value: stats?.payments ?? 0, icon: CreditCard, tone: "border-l-sky-500" },
    { label: "Credits", value: stats?.credits ?? 0, icon: Coins, tone: "border-l-emerald-500" },
    { label: "Contacts", value: stats?.contacts ?? 0, icon: Mail, tone: "border-l-amber-500" },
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
                  <div className="mt-2 text-[1.7rem] font-semibold leading-none tabular-nums text-slate-900">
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
            placeholder="Search notifications…"
            className="h-10 w-[min(280px,70vw)] rounded-full border-slate-200 bg-white pl-9"
          />
        </div>
        <select
          className="h-10 rounded-full border border-slate-200 bg-white px-3 text-[13px]"
          value={kind}
          onChange={(e) => {
            setPage(1);
            setKind(e.target.value);
          }}
        >
          <option value="">All types</option>
          <option value="payment">Payments</option>
          <option value="credit">Credits</option>
          <option value="subscription">Subscriptions</option>
          <option value="user">Registrations</option>
          <option value="contact">Contacts</option>
          <option value="admin">Admin actions</option>
        </select>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-sm">
        {loading ? (
          <div className="grid gap-2 p-4">
            {Array.from({ length: 7 }).map((_, i) => (
              <Skeleton key={i} className="h-14 w-full" />
            ))}
          </div>
        ) : rows.length === 0 ? (
          <div className="grid place-items-center gap-2 px-6 py-16 text-center">
            <div className="grid size-12 place-items-center rounded-full bg-slate-100 text-slate-500">
              <Bell className="size-5" />
            </div>
            <div className="text-[15px] font-medium text-slate-900">No platform activity yet</div>
            <p className="max-w-sm text-[13.5px] text-muted-foreground">
              Payments, credit updates, signups, and contact messages will stream here.
            </p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="bg-muted-bg">Notification</TableHead>
                <TableHead className="bg-muted-bg">Actor</TableHead>
                <TableHead className="bg-muted-bg">Type</TableHead>
                <TableHead className="bg-muted-bg">When</TableHead>
                <TableHead className="bg-muted-bg text-right">Open</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => {
                const Icon = kindIcon(row.kind);
                const name = row.actor?.name || row.actor?.username || "System";
                return (
                  <TableRow key={row.id}>
                    <TableCell>
                      <div className="flex items-start gap-3">
                        <span className="mt-0.5 grid size-9 place-items-center rounded-xl bg-slate-100 text-slate-600">
                          <Icon className="size-4" />
                        </span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-medium text-slate-900">{row.title}</span>
                            {toneBadge(row.tone)}
                          </div>
                          <p className="mt-1 max-w-xl text-[13px] leading-relaxed text-muted-foreground">
                            {row.description}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2.5">
                        <Avatar className="size-8">
                          {row.actor?.avatarUrl ? (
                            <AvatarImage src={row.actor.avatarUrl} alt={name} />
                          ) : null}
                          <AvatarFallback className="bg-slate-900 text-[10px] text-white">
                            {name.slice(0, 2).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <div className="truncate text-[13px] font-medium text-slate-900">
                            {name}
                          </div>
                          <div className="truncate text-[12px] text-muted-foreground">
                            {row.actor?.email || "—"}
                          </div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="normal-case">
                        {row.kind}
                      </Badge>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-[13px] text-slate-600">
                      {formatWhen(row.createdAt)}
                    </TableCell>
                    <TableCell className="text-right">
                      {row.href ? (
                        <Button asChild size="sm" variant="outline" className="rounded-full">
                          <Link href={row.href}>View</Link>
                        </Button>
                      ) : (
                        <span className="text-[12px] text-muted-foreground">—</span>
                      )}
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
          {total} notification{total === 1 ? "" : "s"}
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
