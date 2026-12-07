"use client";

import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  BadgeCheck,
  CalendarClock,
  CheckCircle2,
  Coins,
  CreditCard,
  Layers,
  Mail,
  Shield,
  UserRound,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

type PlanOption = {
  _id: string;
  name: string;
  monthlyPrice: number;
  yearlyPrice?: number | null;
  currency: string;
  includedCredits: number;
  bonusCredits?: number;
  billingPeriod: string;
  description?: string;
};

type Detail = {
  user: {
    id: string;
    email: string;
    username: string;
    name: string;
    avatarUrl?: string | null;
    role: string;
    accountStatus: string;
    createdAt: string;
    lastLoginAt: string | null;
  };
  wallet: { balance: number };
  subscriptions: Array<Record<string, unknown>>;
  payments: Array<Record<string, unknown>>;
  creditHistory: Array<Record<string, unknown>>;
  content: Array<Record<string, unknown>>;
};

function formatDate(value?: string | null) {
  if (!value) return "—";
  return new Date(value).toLocaleString();
}

function UserIdentity({
  user,
  size = "md",
}: {
  user: Detail["user"];
  size?: "md" | "lg";
}) {
  const initials = (user.name || user.username || "U").slice(0, 2).toUpperCase();
  return (
    <div className="flex items-center gap-3">
      <Avatar className={cn(size === "lg" ? "size-12" : "size-10")}>
        {user.avatarUrl ? <AvatarImage src={user.avatarUrl} alt={user.name} /> : null}
        <AvatarFallback className="bg-slate-900 text-white">{initials}</AvatarFallback>
      </Avatar>
      <div className="min-w-0">
        <div className="truncate text-[14px] font-semibold text-slate-900">{user.name}</div>
        <div className="truncate text-[12.5px] text-muted-foreground">{user.email}</div>
      </div>
    </div>
  );
}

export function UserManagePanel({ userId }: { userId: string }) {
  const [data, setData] = useState<Detail | null>(null);
  const [plans, setPlans] = useState<PlanOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [statusOpen, setStatusOpen] = useState(false);
  const [pendingStatus, setPendingStatus] = useState<"active" | "disabled" | null>(null);

  const [planModalOpen, setPlanModalOpen] = useState(false);
  const [planConfirmOpen, setPlanConfirmOpen] = useState(false);
  const [planId, setPlanId] = useState("");

  const [creditModalOpen, setCreditModalOpen] = useState(false);
  const [creditConfirmOpen, setCreditConfirmOpen] = useState(false);
  const [creditAction, setCreditAction] = useState<"add" | "deduct">("add");
  const [creditAmount, setCreditAmount] = useState("");
  const [creditReason, setCreditReason] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [userRes, plansRes] = await Promise.all([
        fetch(`/api/admin/users/${userId}`),
        fetch("/api/admin/plans?status=active"),
      ]);
      const userJson = await userRes.json();
      const plansJson = await plansRes.json();
      if (!userRes.ok || !userJson.ok) {
        toast.error(userJson.error?.message || "Could not load user.");
        return;
      }
      setData(userJson as Detail);
      setPlans(plansJson.plans || []);
    } catch {
      toast.error("Could not load user.");
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    void load();
  }, [load]);

  const selectedPlan = useMemo(
    () => plans.find((plan) => plan._id === planId) || null,
    [plans, planId],
  );

  const currentSub = data?.subscriptions.find((s) => s.status === "active") as
    | { planSnapshot?: { name?: string }; expiresAt?: string }
    | undefined;

  async function confirmStatus() {
    if (!pendingStatus) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accountStatus: pendingStatus }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        toast.error(json.error?.message || "Status update failed.");
        return;
      }
      toast.success(
        pendingStatus === "active" ? "Account reactivated." : "Account disabled.",
      );
      setStatusOpen(false);
      setPendingStatus(null);
      await load();
    } catch {
      toast.error("Status update failed.");
    } finally {
      setBusy(false);
    }
  }

  async function confirmPlan() {
    if (!planId) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/users/${userId}/plan`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId, grantCredits: true }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        toast.error(json.error?.message || "Plan change failed.");
        return;
      }
      toast.success("Plan updated successfully.");
      setPlanConfirmOpen(false);
      setPlanModalOpen(false);
      setPlanId("");
      await load();
    } catch {
      toast.error("Plan change failed.");
    } finally {
      setBusy(false);
    }
  }

  function openCreditConfirm() {
    const amount = Number(creditAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      toast.error("Enter a valid credit amount.");
      return;
    }
    if (creditReason.trim().length < 3) {
      toast.error("A reason is required (min 3 characters).");
      return;
    }
    setCreditConfirmOpen(true);
  }

  async function confirmCredits() {
    const amount = Number(creditAmount);
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/users/${userId}/credits`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: creditAction,
          amount,
          reason: creditReason.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        toast.error(json.error?.message || "Credit update failed.");
        return;
      }
      toast.success(
        creditAction === "add"
          ? `Added ${amount.toLocaleString()} credits.`
          : `Deducted ${amount.toLocaleString()} credits.`,
      );
      setCreditConfirmOpen(false);
      setCreditModalOpen(false);
      setCreditAmount("");
      setCreditReason("");
      setCreditAction("add");
      await load();
    } catch {
      toast.error("Credit update failed.");
    } finally {
      setBusy(false);
    }
  }

  if (loading || !data) {
    return (
      <div className="grid gap-5">
        <Skeleton className="h-10 w-48" />
        <div className="grid gap-5 lg:grid-cols-[0.95fr_1.15fr]">
          <Skeleton className="h-[520px] w-full rounded-3xl" />
          <div className="grid gap-4">
            <Skeleton className="h-40 w-full rounded-3xl" />
            <Skeleton className="h-40 w-full rounded-3xl" />
            <Skeleton className="h-40 w-full rounded-3xl" />
          </div>
        </div>
      </div>
    );
  }

  const { user, wallet } = data;
  const isActive = user.accountStatus === "active";
  const initials = (user.name || user.username || "U").slice(0, 2).toUpperCase();

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/admin/users"
            className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3.5 py-2 text-[13px] font-medium text-slate-700 shadow-sm transition-colors hover:bg-slate-50"
          >
            <ArrowLeft className="size-4" />
            Back to users
          </Link>
          <div className="text-[12.5px] text-muted-foreground">
            Users <span className="mx-1 text-slate-300">/</span>
            <span className="font-medium text-foreground">{user.username}</span>
          </div>
        </div>
        <Badge variant="secondary" className="uppercase tracking-wide">
          Admin only
        </Badge>
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[0.95fr_1.15fr]">
        {/* LEFT — profile */}
        <Card className="overflow-hidden border-border/80 shadow-sm lg:sticky lg:top-20">
          <div className="relative border-b border-border/70 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-700 px-6 pb-16 pt-6 text-white">
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.18),transparent_40%)]" />
            <div className="relative flex items-center justify-between gap-3">
              <div className="text-[12px] font-medium uppercase tracking-[0.08em] text-white/60">
                User profile
              </div>
              <Badge
                variant={isActive ? "success" : "danger"}
                className="border-0 bg-white/15 text-white"
              >
                {user.accountStatus}
              </Badge>
            </div>
          </div>

          <CardContent className="relative -mt-12 grid gap-6 px-6 pb-6">
            <div className="flex flex-col items-center text-center">
              <Avatar className="size-28 ring-4 ring-white shadow-xl">
                {user.avatarUrl ? <AvatarImage src={user.avatarUrl} alt={user.name} /> : null}
                <AvatarFallback className="bg-slate-900 text-2xl font-semibold text-white">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <h1 className="font-display mt-4 text-[2rem] leading-none tracking-tight text-slate-900">
                {user.name}
              </h1>
              <p className="mt-2 flex items-center justify-center gap-1.5 text-[13.5px] text-muted-foreground">
                <Mail className="size-3.5" />
                {user.email}
              </p>
              <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                <Badge variant="secondary" className="gap-1">
                  <Shield className="size-3" />
                  {user.role}
                </Badge>
                <Badge variant={isActive ? "success" : "danger"}>{user.accountStatus}</Badge>
              </div>
            </div>

            <div className="grid gap-3">
              <InfoRow
                icon={Layers}
                label="Current plan"
                value={currentSub?.planSnapshot?.name || "No active plan"}
              />
              <InfoRow
                icon={Coins}
                label="Credit balance"
                value={wallet.balance.toLocaleString()}
              />
              <InfoRow
                icon={CalendarClock}
                label="Last login"
                value={formatDate(user.lastLoginAt)}
              />
              <InfoRow
                icon={UserRound}
                label="Username"
                value={`@${user.username}`}
              />
              <InfoRow
                icon={BadgeCheck}
                label="Joined"
                value={formatDate(user.createdAt)}
              />
            </div>
          </CardContent>
        </Card>

        {/* RIGHT — management */}
        <div className="grid gap-4">
          <Card className="border-border/80 shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-[15px]">
                <span className="grid size-8 place-items-center rounded-xl bg-emerald-50 text-emerald-700">
                  <Shield className="size-4" />
                </span>
                Account status
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap items-center justify-between gap-4">
              <div className="max-w-md">
                <div className="text-[14px] font-medium text-slate-900">
                  {isActive ? "User is active" : "User is disabled"}
                </div>
                <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
                  Toggle access for this account. Disabled users lose platform access; data and
                  history are retained.
                </p>
              </div>
              <div className="flex items-center gap-3 rounded-2xl border border-border bg-slate-50 px-4 py-3">
                <span className="text-[12px] font-medium uppercase tracking-wide text-muted-foreground">
                  {isActive ? "On" : "Off"}
                </span>
                <Switch
                  checked={isActive}
                  onCheckedChange={(checked) => {
                    setPendingStatus(checked ? "active" : "disabled");
                    setStatusOpen(true);
                  }}
                />
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/80 shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-[15px]">
                <span className="grid size-8 place-items-center rounded-xl bg-sky-50 text-sky-700">
                  <CreditCard className="size-4" />
                </span>
                Plan management
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap items-center justify-between gap-4">
              <div className="max-w-md">
                <div className="text-[14px] font-medium text-slate-900">
                  {currentSub?.planSnapshot?.name || "No plan assigned"}
                </div>
                <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
                  Upgrade or reassign this user to an active database plan. Included credits can be
                  granted on confirm.
                </p>
              </div>
              <Button
                variant="primary"
                className="rounded-full"
                onClick={() => {
                  setPlanId("");
                  setPlanModalOpen(true);
                }}
              >
                Upgrade / Manage plan
              </Button>
            </CardContent>
          </Card>

          <Card className="border-border/80 shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-[15px]">
                <span className="grid size-8 place-items-center rounded-xl bg-amber-50 text-amber-700">
                  <Coins className="size-4" />
                </span>
                Credit management
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap items-center justify-between gap-4">
              <div className="max-w-md">
                <div className="text-[28px] font-semibold tracking-tight tabular-nums text-slate-900">
                  {wallet.balance.toLocaleString()}
                  <span className="ml-2 text-[13px] font-medium text-muted-foreground">
                    credits
                  </span>
                </div>
                <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
                  Add or deduct credits with a required reason. Every change is written to the
                  credit ledger.
                </p>
              </div>
              <Button
                variant="primary"
                className="rounded-full"
                onClick={() => {
                  setCreditAction("add");
                  setCreditAmount("");
                  setCreditReason("");
                  setCreditModalOpen(true);
                }}
              >
                Manage credits
              </Button>
            </CardContent>
          </Card>

          <Card className="border-border/80 shadow-sm">
            <CardHeader>
              <CardTitle className="text-[15px]">Credit transaction history</CardTitle>
            </CardHeader>
            <CardContent>
              <HistoryTable
                rows={data.creditHistory}
                empty="No credit transactions yet."
                columns={["type", "amount", "balanceAfter", "note", "createdAt"]}
              />
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Status confirmation — alert style */}
      <Dialog
        open={statusOpen}
        onOpenChange={(open) => {
          setStatusOpen(open);
          if (!open) setPendingStatus(null);
        }}
      >
        <DialogContent className="text-center sm:text-left">
          <DialogIcon tone={pendingStatus === "disabled" ? "danger" : "success"}>
            {pendingStatus === "disabled" ? (
              <AlertTriangle className="size-5" />
            ) : (
              <CheckCircle2 className="size-5" />
            )}
          </DialogIcon>
          <DialogHeader>
            <DialogTitle>
              {pendingStatus === "disabled" ? "Disable this account?" : "Reactivate this account?"}
            </DialogTitle>
            <DialogDescription>
              {pendingStatus === "disabled"
                ? "This user will immediately lose platform access. Their data and history stay intact."
                : "This user will regain full platform access."}
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-left">
            <UserIdentity user={user} />
          </div>
          <DialogFooter className="sm:grid sm:grid-cols-2">
            <Button
              variant="outline"
              className="w-full rounded-xl border-slate-200 bg-white"
              disabled={busy}
              onClick={() => {
                setStatusOpen(false);
                setPendingStatus(null);
              }}
            >
              Cancel
            </Button>
            <Button
              variant={pendingStatus === "disabled" ? "destructive" : "primary"}
              className="w-full rounded-xl"
              disabled={busy}
              onClick={() => void confirmStatus()}
            >
              {busy ? "Saving…" : "Confirm"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Plan form modal */}
      <Dialog open={planModalOpen} onOpenChange={setPlanModalOpen}>
        <DialogContent className="w-[min(460px,calc(100%-2rem))]">
          <DialogIcon tone="brand">
            <CreditCard className="size-5" />
          </DialogIcon>
          <DialogHeader>
            <DialogTitle>Upgrade / manage plan</DialogTitle>
            <DialogDescription>
              Choose an active plan from the database for this account.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3">
              <UserIdentity user={user} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="plan-select" className="text-[12.5px] text-slate-500">
                Select plan
              </Label>
              <select
                id="plan-select"
                className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 outline-none transition-colors focus:border-slate-300 focus:bg-white focus-visible:ring-2 focus-visible:ring-slate-900/10"
                value={planId}
                onChange={(e) => setPlanId(e.target.value)}
              >
                <option value="">Choose a plan…</option>
                {plans.map((plan) => (
                  <option key={plan._id} value={plan._id}>
                    {plan.name} — {plan.currency} {plan.monthlyPrice}/mo · {plan.includedCredits}{" "}
                    credits
                  </option>
                ))}
              </select>
              {plans.length === 0 ? (
                <p className="text-[12.5px] text-amber-600">
                  No active plans found. Create one under Plans first.
                </p>
              ) : null}
            </div>
            {selectedPlan ? (
              <div className="rounded-xl border border-[rgba(239,90,42,0.18)] bg-[rgba(239,90,42,0.06)] p-3.5 text-[13px]">
                <div className="font-semibold text-slate-900">{selectedPlan.name}</div>
                <div className="mt-1 text-slate-500">
                  {selectedPlan.currency} {selectedPlan.monthlyPrice}/mo
                  {selectedPlan.yearlyPrice != null
                    ? ` · ${selectedPlan.currency} ${selectedPlan.yearlyPrice}/yr`
                    : ""}
                </div>
                <div className="mt-2 text-slate-700">
                  Includes {selectedPlan.includedCredits.toLocaleString()} credits
                  {(selectedPlan.bonusCredits || 0) > 0
                    ? ` + ${(selectedPlan.bonusCredits || 0).toLocaleString()} bonus`
                    : ""}
                </div>
              </div>
            ) : null}
          </div>
          <DialogFooter className="sm:grid sm:grid-cols-2">
            <Button
              variant="outline"
              className="w-full rounded-xl border-slate-200 bg-white"
              onClick={() => setPlanModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              className="w-full rounded-xl"
              disabled={!planId}
              onClick={() => setPlanConfirmOpen(true)}
            >
              Continue
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Plan final confirmation */}
      <Dialog open={planConfirmOpen} onOpenChange={setPlanConfirmOpen}>
        <DialogContent>
          <DialogIcon tone="brand">
            <Layers className="size-5" />
          </DialogIcon>
          <DialogHeader>
            <DialogTitle>Apply plan change?</DialogTitle>
            <DialogDescription>
              Assign <span className="font-medium text-slate-800">{selectedPlan?.name}</span> to{" "}
              {user.name} and grant included credits per plan policy.
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3">
            <UserIdentity user={user} />
            <div className="mt-3 border-t border-slate-200 pt-3 text-[13px] text-slate-500">
              New plan:{" "}
              <span className="font-medium text-slate-900">{selectedPlan?.name || "—"}</span>
            </div>
          </div>
          <DialogFooter className="sm:grid sm:grid-cols-2">
            <Button
              variant="outline"
              className="w-full rounded-xl border-slate-200 bg-white"
              disabled={busy}
              onClick={() => setPlanConfirmOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              className="w-full rounded-xl"
              disabled={busy || !planId}
              onClick={() => void confirmPlan()}
            >
              {busy ? "Saving…" : "Confirm"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Credits form modal */}
      <Dialog open={creditModalOpen} onOpenChange={setCreditModalOpen}>
        <DialogContent className="w-[min(460px,calc(100%-2rem))]">
          <DialogIcon tone="warning">
            <Coins className="size-5" />
          </DialogIcon>
          <DialogHeader>
            <DialogTitle>Manage credits</DialogTitle>
            <DialogDescription>
              Adjust this user’s balance. A reason is required and written to the ledger.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3">
              <UserIdentity user={user} />
              <div className="mt-3 flex items-end justify-between border-t border-slate-200 pt-3">
                <span className="text-[12.5px] text-slate-500">Current balance</span>
                <span className="text-[20px] font-semibold tabular-nums text-slate-900">
                  {wallet.balance.toLocaleString()}
                </span>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="credit-action" className="text-[12.5px] text-slate-500">
                  Action
                </Label>
                <select
                  id="credit-action"
                  className="h-11 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm outline-none focus:bg-white focus-visible:ring-2 focus-visible:ring-slate-900/10"
                  value={creditAction}
                  onChange={(e) => setCreditAction(e.target.value as "add" | "deduct")}
                >
                  <option value="add">Add credits</option>
                  <option value="deduct">Deduct credits</option>
                </select>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="credit-amount" className="text-[12.5px] text-slate-500">
                  Amount
                </Label>
                <Input
                  id="credit-amount"
                  type="number"
                  min={1}
                  inputMode="numeric"
                  placeholder="e.g. 500"
                  className="h-11 rounded-xl border-slate-200 bg-slate-50 focus:bg-white"
                  value={creditAmount}
                  onChange={(e) => setCreditAmount(e.target.value)}
                />
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="credit-reason" className="text-[12.5px] text-slate-500">
                Reason (required)
              </Label>
              <Textarea
                id="credit-reason"
                value={creditReason}
                onChange={(e) => setCreditReason(e.target.value)}
                placeholder="Why are you adjusting this balance?"
                className="min-h-24 rounded-xl border-slate-200 bg-slate-50 focus:bg-white"
              />
            </div>
          </div>
          <DialogFooter className="sm:grid sm:grid-cols-2">
            <Button
              variant="outline"
              className="w-full rounded-xl border-slate-200 bg-white"
              onClick={() => setCreditModalOpen(false)}
            >
              Cancel
            </Button>
            <Button variant="primary" className="w-full rounded-xl" onClick={openCreditConfirm}>
              Continue
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Credits final confirmation */}
      <Dialog open={creditConfirmOpen} onOpenChange={setCreditConfirmOpen}>
        <DialogContent>
          <DialogIcon tone={creditAction === "deduct" ? "danger" : "success"}>
            {creditAction === "deduct" ? (
              <AlertTriangle className="size-5" />
            ) : (
              <CheckCircle2 className="size-5" />
            )}
          </DialogIcon>
          <DialogHeader>
            <DialogTitle>
              Confirm credit {creditAction === "add" ? "addition" : "deduction"}?
            </DialogTitle>
            <DialogDescription>
              This writes a ledger entry and updates the live wallet balance.
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-[13.5px]">
            <UserIdentity user={user} />
            <div className="mt-3 grid gap-1.5 border-t border-slate-200 pt-3">
              <div className="flex justify-between gap-3">
                <span className="text-slate-500">Action</span>
                <span className="font-medium capitalize text-slate-900">{creditAction}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-slate-500">Amount</span>
                <span className="font-medium tabular-nums text-slate-900">
                  {Number(creditAmount || 0).toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-slate-500">Reason</span>
                <span className="max-w-[60%] text-right font-medium text-slate-900">
                  {creditReason.trim()}
                </span>
              </div>
            </div>
          </div>
          <DialogFooter className="sm:grid sm:grid-cols-2">
            <Button
              variant="outline"
              className="w-full rounded-xl border-slate-200 bg-white"
              disabled={busy}
              onClick={() => setCreditConfirmOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant={creditAction === "deduct" ? "destructive" : "primary"}
              className="w-full rounded-xl"
              disabled={busy}
              onClick={() => void confirmCredits()}
            >
              {busy ? "Saving…" : "Confirm"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function InfoRow({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-border/80 bg-slate-50/80 px-3.5 py-3">
      <span className="mt-0.5 grid size-8 place-items-center rounded-xl bg-white text-slate-600 shadow-sm ring-1 ring-slate-200/80">
        <Icon className="size-4" />
      </span>
      <div className="min-w-0">
        <div className="text-[11.5px] font-medium uppercase tracking-[0.06em] text-muted-foreground">
          {label}
        </div>
        <div className="mt-0.5 truncate text-[14px] font-medium text-slate-900">{value}</div>
      </div>
    </div>
  );
}

function HistoryTable({
  rows,
  empty,
  columns,
}: {
  rows: Array<Record<string, unknown>>;
  empty: string;
  columns: string[];
}) {
  if (!rows.length) {
    return (
      <div className="grid place-items-center rounded-2xl border border-dashed border-border px-5 py-10 text-center text-sm text-muted-foreground">
        {empty}
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-border">
      <div className="max-h-[320px] overflow-auto">
        <table className="w-full caption-bottom text-sm">
          <thead className="sticky top-0 z-10">
            <tr className="border-b border-border bg-muted-bg">
              {columns.map((c) => (
                <th
                  key={c}
                  className="h-10 px-3 text-left text-[11px] font-medium uppercase tracking-wide text-muted-foreground"
                >
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, idx) => (
              <tr key={String(row._id || idx)} className="border-b border-border last:border-0">
                {columns.map((c) => (
                  <td key={c} className="px-3 py-2.5 align-middle text-[13px]">
                    {row[c] == null
                      ? "—"
                      : typeof row[c] === "string" || typeof row[c] === "number"
                        ? String(row[c])
                        : new Date(String(row[c])).toString() !== "Invalid Date" &&
                            String(row[c]).includes("T")
                          ? new Date(String(row[c])).toLocaleString()
                          : JSON.stringify(row[c])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
