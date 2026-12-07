"use client";

import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  Coins,
  CreditCard,
  Layers,
  Mail,
  Receipt,
  Shield,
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
  billingPeriod?: string;
  description?: string;
};

type Detail = {
  subscription: {
    id: string;
    status: string;
    amount: number;
    currency: string;
    billingPeriod: string;
    startsAt: string;
    expiresAt: string;
    paymentReference?: string | null;
    planSnapshot?: {
      name?: string;
      includedCredits?: number;
      bonusCredits?: number;
    };
  };
  user: {
    id: string;
    email: string;
    name: string;
    username: string;
    avatarUrl?: string | null;
  };
  wallet: { balance: number };
  payment: {
    id: string;
    status: string;
    amount: number;
    currency: string;
    method?: string;
    transactionReference?: string;
  } | null;
  plan: {
    name?: string;
    includedCredits: number;
    bonusCredits: number;
  };
  plans: PlanOption[];
};

const fieldClass =
  "h-11 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm outline-none transition-colors focus:border-slate-300 focus:bg-white focus-visible:ring-2 focus-visible:ring-slate-900/10";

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

export function SubscriptionManagePanel({ subscriptionId }: { subscriptionId: string }) {
  const [data, setData] = useState<Detail | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [planModalOpen, setPlanModalOpen] = useState(false);
  const [planConfirmOpen, setPlanConfirmOpen] = useState(false);
  const [planId, setPlanId] = useState("");
  const [billingPeriod, setBillingPeriod] = useState<"monthly" | "yearly">("monthly");

  const [creditModalOpen, setCreditModalOpen] = useState(false);
  const [creditConfirmOpen, setCreditConfirmOpen] = useState(false);
  const [creditAction, setCreditAction] = useState<"add" | "deduct">("add");
  const [creditAmount, setCreditAmount] = useState("");
  const [creditReason, setCreditReason] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/subscriptions/${subscriptionId}`);
      const json = await res.json();
      if (!res.ok || !json.ok) {
        toast.error(json.error?.message || "Could not load subscription.");
        return;
      }
      setData(json as Detail);
    } catch {
      toast.error("Could not load subscription.");
    } finally {
      setLoading(false);
    }
  }, [subscriptionId]);

  useEffect(() => {
    void load();
  }, [load]);

  const selectedPlan = useMemo(
    () => data?.plans.find((p) => p._id === planId) || null,
    [data?.plans, planId],
  );

  const selectedAmount = useMemo(() => {
    if (!selectedPlan) return null;
    if (billingPeriod === "yearly" && selectedPlan.yearlyPrice != null) {
      return selectedPlan.yearlyPrice;
    }
    return selectedPlan.monthlyPrice;
  }, [selectedPlan, billingPeriod]);

  async function confirmPlanChange() {
    if (!planId) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/subscriptions/${subscriptionId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "change_plan",
          planId,
          billingPeriod,
          grantCredits: true,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        toast.error(json.error?.message || "Plan change failed.");
        return;
      }
      toast.success("Subscription plan updated.");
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
    if (!data) return;
    const amount = Number(creditAmount);
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/users/${data.user.id}/credits`, {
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
          <Skeleton className="h-[560px] w-full rounded-3xl" />
          <div className="grid gap-4">
            <Skeleton className="h-44 w-full rounded-3xl" />
            <Skeleton className="h-44 w-full rounded-3xl" />
          </div>
        </div>
      </div>
    );
  }

  const { user, subscription, wallet, payment, plan } = data;
  const initials = (user.name || user.username || "U").slice(0, 2).toUpperCase();
  const included =
    plan.includedCredits + (plan.bonusCredits || 0) ||
    (subscription.planSnapshot?.includedCredits || 0) +
      (subscription.planSnapshot?.bonusCredits || 0);

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center gap-3">
        <Link
          href="/admin/subscriptions"
          className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3.5 py-2 text-[13px] font-medium text-slate-700 shadow-sm transition-colors hover:bg-slate-50"
        >
          <ArrowLeft className="size-4" />
          Back to subscriptions
        </Link>
        <div className="text-[12.5px] text-muted-foreground">
          Subscriptions <span className="mx-1 text-slate-300">/</span>
          <span className="font-medium text-foreground">{user.username || user.email}</span>
        </div>
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[0.95fr_1.15fr]">
        <Card className="overflow-hidden border-border/80 shadow-sm lg:sticky lg:top-20">
          <div className="relative border-b border-border/70 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-700 px-6 pb-16 pt-6 text-white">
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.18),transparent_40%)]" />
            <div className="relative flex items-center justify-between gap-3">
              <div className="text-[12px] font-medium uppercase tracking-[0.08em] text-white/60">
                Subscription profile
              </div>
              <Badge
                variant={subscription.status === "active" ? "success" : "secondary"}
                className="border-0 bg-white/15 text-white"
              >
                {subscription.status}
              </Badge>
            </div>
          </div>

          <CardContent className="relative -mt-12 grid gap-5 px-6 pb-6">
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
            </div>

            <div className="grid gap-3">
              <InfoRow
                icon={Layers}
                label="Current plan"
                value={plan.name || subscription.planSnapshot?.name || "—"}
              />
              <InfoRow
                icon={CreditCard}
                label="Subscription price"
                value={`${subscription.currency} ${subscription.amount}`}
              />
              <InfoRow
                icon={Shield}
                label="Billing period"
                value={subscription.billingPeriod}
              />
              <InfoRow
                icon={CalendarClock}
                label="Start date"
                value={formatDate(subscription.startsAt)}
              />
              <InfoRow
                icon={CalendarClock}
                label="Expiry date"
                value={formatDate(subscription.expiresAt)}
              />
              <InfoRow
                icon={Receipt}
                label="Payment status"
                value={payment?.status || "No linked payment"}
              />
              <InfoRow
                icon={Coins}
                label="Credits included"
                value={included.toLocaleString()}
              />
              <InfoRow
                icon={Coins}
                label="Remaining credits"
                value={wallet.balance.toLocaleString()}
              />
            </div>
          </CardContent>
        </Card>

        <div className="grid gap-4">
          <Card className="border-border/80 shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-[15px]">
                <span className="grid size-8 place-items-center rounded-xl bg-sky-50 text-sky-700">
                  <CreditCard className="size-4" />
                </span>
                Upgrade / change plan
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap items-center justify-between gap-4">
              <div className="max-w-md">
                <div className="text-[14px] font-medium text-slate-900">
                  {plan.name || "No plan"}
                </div>
                <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
                  Reassign this subscription to another active database plan. Included credits can
                  be granted on confirm.
                </p>
              </div>
              <Button
                variant="primary"
                className="rounded-full"
                onClick={() => {
                  setPlanId("");
                  setBillingPeriod(
                    subscription.billingPeriod === "yearly" ? "yearly" : "monthly",
                  );
                  setPlanModalOpen(true);
                }}
              >
                Upgrade plan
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
                    remaining
                  </span>
                </div>
                <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
                  Add or deduct credits for this subscriber. Every change is written to the ledger.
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
        </div>
      </div>

      {/* Plan modal */}
      <Dialog open={planModalOpen} onOpenChange={setPlanModalOpen}>
        <DialogContent className="w-[min(480px,calc(100%-1.5rem))]">
          <DialogIcon tone="brand">
            <CreditCard className="size-5" />
          </DialogIcon>
          <DialogHeader>
            <DialogTitle>Upgrade / change plan</DialogTitle>
            <DialogDescription>
              Choose an active plan from the database for this subscription.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3">
              <UserIdentity user={user} />
              <div className="mt-3 border-t border-slate-200 pt-3 text-[13px] text-slate-500">
                Current plan:{" "}
                <span className="font-medium text-slate-900">
                  {plan.name || subscription.planSnapshot?.name || "—"}
                </span>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="grid gap-1.5 sm:col-span-2">
                <Label className="text-[12.5px] text-slate-500">Select plan</Label>
                <select
                  className={cn(fieldClass, "w-full")}
                  value={planId}
                  onChange={(e) => setPlanId(e.target.value)}
                >
                  <option value="">Choose a plan…</option>
                  {data.plans.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.name} — {p.currency} {p.monthlyPrice}/mo · {p.includedCredits} credits
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid gap-1.5">
                <Label className="text-[12.5px] text-slate-500">Billing period</Label>
                <select
                  className={cn(fieldClass, "w-full")}
                  value={billingPeriod}
                  onChange={(e) =>
                    setBillingPeriod(e.target.value as "monthly" | "yearly")
                  }
                >
                  <option value="monthly">Monthly</option>
                  <option value="yearly">Yearly</option>
                </select>
              </div>
            </div>
            {selectedPlan ? (
              <div className="rounded-xl border border-[rgba(239,90,42,0.18)] bg-[rgba(239,90,42,0.06)] p-3.5 text-[13px]">
                <div className="font-semibold text-slate-900">{selectedPlan.name}</div>
                <div className="mt-1 text-slate-500">
                  {selectedPlan.currency} {selectedAmount}/{billingPeriod === "yearly" ? "yr" : "mo"}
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
              className="w-full rounded-xl"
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
              Confirm plan change
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={planConfirmOpen} onOpenChange={setPlanConfirmOpen}>
        <DialogContent>
          <DialogIcon tone="brand">
            <Layers className="size-5" />
          </DialogIcon>
          <DialogHeader>
            <DialogTitle>Apply plan change?</DialogTitle>
            <DialogDescription>
              Update this subscription to{" "}
              <span className="font-medium text-slate-800">{selectedPlan?.name}</span> and grant
              included credits.
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3">
            <UserIdentity user={user} />
          </div>
          <DialogFooter className="sm:grid sm:grid-cols-2">
            <Button
              variant="outline"
              className="w-full rounded-xl"
              disabled={busy}
              onClick={() => setPlanConfirmOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              className="w-full rounded-xl"
              disabled={busy || !planId}
              onClick={() => void confirmPlanChange()}
            >
              {busy ? "Saving…" : "Confirm"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Credits */}
      <Dialog open={creditModalOpen} onOpenChange={setCreditModalOpen}>
        <DialogContent className="w-[min(480px,calc(100%-1.5rem))]">
          <DialogIcon tone="warning">
            <Coins className="size-5" />
          </DialogIcon>
          <DialogHeader>
            <DialogTitle>Manage credits</DialogTitle>
            <DialogDescription>
              Adjust this subscriber’s balance. A reason is required and written to the ledger.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3">
              <UserIdentity user={user} size="lg" />
              <div className="mt-3 flex items-end justify-between border-t border-slate-200 pt-3">
                <span className="text-[12.5px] text-slate-500">Current balance</span>
                <span className="text-[20px] font-semibold tabular-nums text-slate-900">
                  {wallet.balance.toLocaleString()}
                </span>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label className="text-[12.5px] text-slate-500">Action</Label>
                <select
                  className={cn(fieldClass, "w-full")}
                  value={creditAction}
                  onChange={(e) => setCreditAction(e.target.value as "add" | "deduct")}
                >
                  <option value="add">Add credits</option>
                  <option value="deduct">Deduct credits</option>
                </select>
              </div>
              <div className="grid gap-1.5">
                <Label className="text-[12.5px] text-slate-500">Amount</Label>
                <Input
                  type="number"
                  min={1}
                  className={fieldClass}
                  value={creditAmount}
                  onChange={(e) => setCreditAmount(e.target.value)}
                  placeholder="e.g. 500"
                />
              </div>
            </div>
            <div className="grid gap-1.5">
              <Label className="text-[12.5px] text-slate-500">Reason (required)</Label>
              <Textarea
                className="min-h-24 rounded-xl border-slate-200 bg-slate-50 focus:bg-white"
                value={creditReason}
                onChange={(e) => setCreditReason(e.target.value)}
                placeholder="Why are you adjusting this balance?"
              />
            </div>
          </div>
          <DialogFooter className="sm:grid sm:grid-cols-2">
            <Button
              variant="outline"
              className="w-full rounded-xl"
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
              className="w-full rounded-xl"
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
        <div className="mt-0.5 truncate text-[14px] font-medium capitalize text-slate-900">
          {value}
        </div>
      </div>
    </div>
  );
}
