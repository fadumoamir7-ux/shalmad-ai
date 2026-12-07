"use client";

import {
  AlertTriangle,
  CheckCircle2,
  Coins,
  Search,
  Settings2,
  TrendingDown,
  Wallet,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogIcon,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

type PlanOption = { _id: string; name: string; slug: string };

type Stats = {
  walletCount: number;
  circulation: number;
  totalIssued: number;
  totalDeducted: number;
  lowBalance: number;
};

type WalletRow = {
  userId: string;
  email: string;
  name: string;
  username: string;
  avatarUrl?: string | null;
  balance: number;
  plan: string;
};

export function CreditsTable() {
  const [rows, setRows] = useState<WalletRow[]>([]);
  const [plans, setPlans] = useState<PlanOption[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [q, setQ] = useState("");
  const [planId, setPlanId] = useState("");
  const [balance, setBalance] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);

  const [selected, setSelected] = useState<WalletRow | null>(null);
  const [manageOpen, setManageOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [newCredits, setNewCredits] = useState("");
  const [reason, setReason] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "20",
      });
      if (q.trim()) params.set("q", q.trim());
      if (planId) params.set("planId", planId);
      if (balance) params.set("balance", balance);
      const res = await fetch(`/api/admin/credits?${params}`);
      const data = await res.json();
      if (!res.ok || !data.ok) {
        toast.error(data.error?.message || "Could not load credits.");
        return;
      }
      setRows(data.wallets || []);
      setPlans(data.plans || []);
      setStats(data.stats || null);
      setTotal(data.total || 0);
    } catch {
      toast.error("Could not load credits.");
    } finally {
      setLoading(false);
    }
  }, [page, q, planId, balance]);

  useEffect(() => {
    const t = setTimeout(() => void load(), q ? 250 : 0);
    return () => clearTimeout(t);
  }, [load, q]);

  const pages = Math.max(1, Math.ceil(total / 20));

  function openManage(row: WalletRow) {
    setSelected(row);
    setNewCredits(String(row.balance));
    setReason("");
    setManageOpen(true);
  }

  function getCreditDelta() {
    if (!selected) return null;
    const next = Number(newCredits);
    if (!Number.isFinite(next) || next < 0 || !Number.isInteger(next)) return null;
    const delta = next - selected.balance;
    if (delta === 0) return { next, delta: 0, action: null as "add" | "deduct" | null };
    return {
      next,
      delta: Math.abs(delta),
      action: (delta > 0 ? "add" : "deduct") as "add" | "deduct",
    };
  }

  function openConfirm() {
    const change = getCreditDelta();
    if (!change) {
      toast.error("Enter a valid whole credit number.");
      return;
    }
    if (!change.action) {
      toast.error("Change the credit balance before continuing.");
      return;
    }
    if (reason.trim().length < 3) {
      toast.error("A reason is required (min 3 characters).");
      return;
    }
    setConfirmOpen(true);
  }

  async function confirmCredits() {
    if (!selected) return;
    const change = getCreditDelta();
    if (!change?.action) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/users/${selected.userId}/credits`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: change.action,
          amount: change.delta,
          reason: reason.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        toast.error(data.error?.message || "Credit update failed.");
        return;
      }
      toast.success(
        change.action === "add"
          ? `Added ${change.delta.toLocaleString()} credits.`
          : `Deducted ${change.delta.toLocaleString()} credits.`,
      );
      setConfirmOpen(false);
      setManageOpen(false);
      setSelected(null);
      await load();
    } catch {
      toast.error("Credit update failed.");
    } finally {
      setBusy(false);
    }
  }

  const cards = [
    {
      label: "Wallets",
      value: stats?.walletCount ?? 0,
      icon: Wallet,
      tone: "border-l-slate-400 from-slate-300/40 text-slate-600",
    },
    {
      label: "In circulation",
      value: (stats?.circulation ?? 0).toLocaleString(),
      icon: Coins,
      tone: "border-l-sky-500 from-sky-300/45 text-sky-600",
    },
    {
      label: "Total issued",
      value: (stats?.totalIssued ?? 0).toLocaleString(),
      icon: CheckCircle2,
      tone: "border-l-emerald-500 from-emerald-300/45 text-emerald-600",
    },
    {
      label: "Total deducted",
      value: (stats?.totalDeducted ?? 0).toLocaleString(),
      icon: TrendingDown,
      tone: "border-l-[var(--accent,#ef5a2a)] from-orange-300/40 text-[var(--accent,#ef5a2a)]",
    },
    {
      label: "Low balance",
      value: stats?.lowBalance ?? 0,
      icon: AlertTriangle,
      tone: "border-l-amber-500 from-amber-300/50 text-amber-600",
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
            placeholder="Search user, email…"
            className="h-10 w-[min(280px,70vw)] rounded-full border-slate-200 bg-white pl-9"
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
          value={balance}
          onChange={(e) => {
            setPage(1);
            setBalance(e.target.value);
          }}
        >
          <option value="">All balances</option>
          <option value="zero">Zero credits</option>
          <option value="low">Low (&lt; 500)</option>
          <option value="healthy">Healthy (≥ 500)</option>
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
              <Coins className="size-5" />
            </div>
            <div className="text-[15px] font-medium text-slate-900">No credit wallets found</div>
            <p className="max-w-sm text-[13.5px] text-muted-foreground">
              User balances will appear here once accounts exist.
            </p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="bg-muted-bg">User</TableHead>
                <TableHead className="bg-muted-bg">Email</TableHead>
                <TableHead className="bg-muted-bg">Plan</TableHead>
                <TableHead className="bg-muted-bg">Credits</TableHead>
                <TableHead className="bg-muted-bg text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => {
                const name = row.name || row.username || "User";
                const initials = name.slice(0, 2).toUpperCase();
                return (
                  <TableRow key={row.userId}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar className="size-9">
                          {row.avatarUrl ? (
                            <AvatarImage src={row.avatarUrl} alt={name} />
                          ) : null}
                          <AvatarFallback className="bg-slate-900 text-[11px] text-white">
                            {initials}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <div className="truncate font-medium text-slate-900">{name}</div>
                          <div className="truncate text-xs text-muted-foreground">
                            @{row.username}
                          </div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-slate-700">{row.email}</TableCell>
                    <TableCell>
                      {row.plan === "—" ? (
                        <span className="text-muted-foreground">—</span>
                      ) : (
                        <Badge variant="secondary">{row.plan}</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <span className="text-[16px] font-semibold tabular-nums text-slate-900">
                        {row.balance.toLocaleString()}
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        className="rounded-full"
                        onClick={() => openManage(row)}
                      >
                        <Settings2 className="size-3.5" />
                        Manage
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
          {total} user{total === 1 ? "" : "s"}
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

      {/* Manage modal */}
      <Dialog open={manageOpen} onOpenChange={setManageOpen}>
        <DialogContent className="w-[min(460px,calc(100%-1.5rem))]">
          <DialogIcon tone="neutral">
            <Coins className="size-5" />
          </DialogIcon>
          <DialogHeader>
            <DialogTitle>Manage credits</DialogTitle>
            <DialogDescription>
              Update this user’s balance. The difference is added or deducted and logged.
            </DialogDescription>
          </DialogHeader>

          {selected ? (
            <div className="grid gap-4">
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3">
                <div className="flex items-center gap-3">
                  <Avatar className="size-11">
                    {selected.avatarUrl ? (
                      <AvatarImage src={selected.avatarUrl} alt={selected.name} />
                    ) : null}
                    <AvatarFallback className="bg-slate-900 text-[12px] text-white">
                      {(selected.name || selected.username || "U").slice(0, 2).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <div className="truncate text-[14px] font-semibold text-slate-900">
                      {selected.name || selected.username}
                    </div>
                    <div className="truncate text-[12.5px] text-slate-500">{selected.email}</div>
                  </div>
                </div>
                <div className="mt-3 flex items-end justify-between border-t border-slate-200 pt-3">
                  <span className="text-[12.5px] text-slate-500">Current credits</span>
                  <span className="text-[22px] font-semibold tabular-nums text-slate-900">
                    {selected.balance.toLocaleString()}
                  </span>
                </div>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="credits-new-balance" className="text-[12.5px] text-slate-500">
                  New credit balance
                </Label>
                <Input
                  id="credits-new-balance"
                  type="number"
                  min={0}
                  step={1}
                  inputMode="numeric"
                  className="h-11 rounded-xl border-slate-200 bg-slate-50 text-[15px] font-semibold tabular-nums text-slate-900 caret-slate-900 placeholder:text-slate-400 focus:bg-white focus-visible:border-slate-300 focus-visible:ring-slate-900/10"
                  value={newCredits}
                  onChange={(e) => setNewCredits(e.target.value)}
                  placeholder="0"
                />
                {(() => {
                  const change = getCreditDelta();
                  if (!change?.action) return null;
                  return (
                    <p className="text-[12.5px] text-slate-500">
                      Will {change.action}{" "}
                      <span className="font-semibold tabular-nums text-slate-900">
                        {change.delta.toLocaleString()}
                      </span>
                      {" · "}new balance{" "}
                      <span className="font-semibold tabular-nums text-slate-900">
                        {change.next.toLocaleString()}
                      </span>
                    </p>
                  );
                })()}
              </div>

              <div className="grid gap-2">
                <Label htmlFor="credits-reason" className="text-[12.5px] text-slate-500">
                  Reason (required)
                </Label>
                <Textarea
                  id="credits-reason"
                  className="min-h-24 rounded-xl border-slate-200 bg-slate-50 text-slate-900 caret-slate-900 placeholder:text-slate-400 focus:bg-white focus-visible:border-slate-300 focus-visible:ring-slate-900/10"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Why are you updating this balance?"
                />
              </div>
            </div>
          ) : null}

          <DialogFooter className="sm:grid sm:grid-cols-2">
            <Button
              variant="outline"
              className="w-full rounded-xl border-slate-200 bg-white"
              onClick={() => setManageOpen(false)}
            >
              Cancel
            </Button>
            <Button variant="primary" className="w-full rounded-xl" onClick={openConfirm}>
              Continue
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirm modal */}
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="w-[min(420px,calc(100%-1.5rem))]">
          {(() => {
            const change = getCreditDelta();
            const isDeduct = change?.action === "deduct";
            return (
              <>
                <DialogIcon tone="neutral">
                  {isDeduct ? (
                    <AlertTriangle className="size-5" />
                  ) : (
                    <CheckCircle2 className="size-5" />
                  )}
                </DialogIcon>
                <DialogHeader>
                  <DialogTitle>
                    Confirm credit {isDeduct ? "deduction" : "addition"}?
                  </DialogTitle>
                  <DialogDescription>
                    This updates the live wallet and writes a ledger entry.
                  </DialogDescription>
                </DialogHeader>
                {selected && change?.action ? (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-[13.5px]">
                    <div className="flex items-center gap-3">
                      <Avatar className="size-10">
                        {selected.avatarUrl ? (
                          <AvatarImage src={selected.avatarUrl} alt={selected.name} />
                        ) : null}
                        <AvatarFallback className="bg-slate-900 text-white">
                          {(selected.name || selected.username || "U")
                            .slice(0, 2)
                            .toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <div className="truncate font-semibold text-slate-900">
                          {selected.name || selected.username}
                        </div>
                        <div className="truncate text-[12.5px] text-slate-500">
                          {selected.email}
                        </div>
                      </div>
                    </div>
                    <div className="mt-3 grid gap-1.5 border-t border-slate-200 pt-3">
                      <div className="flex justify-between gap-3">
                        <span className="text-slate-500">Current</span>
                        <span className="font-medium tabular-nums text-slate-900">
                          {selected.balance.toLocaleString()}
                        </span>
                      </div>
                      <div className="flex justify-between gap-3">
                        <span className="text-slate-500">
                          {isDeduct ? "Deduct" : "Add"}
                        </span>
                        <span className="font-medium tabular-nums text-slate-900">
                          {isDeduct ? "−" : "+"}
                          {change.delta.toLocaleString()}
                        </span>
                      </div>
                      <div className="flex justify-between gap-3">
                        <span className="text-slate-500">New balance</span>
                        <span className="font-semibold tabular-nums text-slate-900">
                          {change.next.toLocaleString()}
                        </span>
                      </div>
                      <div className="flex justify-between gap-3">
                        <span className="text-slate-500">Reason</span>
                        <span className="max-w-[60%] text-right font-medium text-slate-900">
                          {reason.trim()}
                        </span>
                      </div>
                    </div>
                  </div>
                ) : null}
                <DialogFooter className="sm:grid sm:grid-cols-2">
                  <Button
                    variant="outline"
                    className="w-full rounded-xl border-slate-200 bg-white"
                    disabled={busy}
                    onClick={() => setConfirmOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    variant="primary"
                    className="w-full rounded-xl"
                    disabled={busy}
                    onClick={() => void confirmCredits()}
                  >
                    {busy ? "Saving…" : "Confirm"}
                  </Button>
                </DialogFooter>
              </>
            );
          })()}
        </DialogContent>
      </Dialog>
    </div>
  );
}
