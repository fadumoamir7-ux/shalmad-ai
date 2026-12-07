"use client";

import {
  AlertTriangle,
  Archive,
  CheckCircle2,
  Coins,
  Eye,
  Layers,
  PauseCircle,
  Pencil,
  Plus,
  Power,
  Search,
  Users,
  Wallet,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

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
import { Switch } from "@/components/ui/switch";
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

type Plan = {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  monthlyPrice: number;
  yearlyPrice?: number | null;
  currency: string;
  billingPeriod: "monthly" | "yearly" | "both";
  includedCredits: number;
  bonusCredits?: number;
  maxConcurrentGenerations?: number;
  maxImageResolution?: string;
  videoDurationLimitSec?: number;
  generationHistoryDays?: number;
  savedPresets?: boolean;
  approxVideosLabel?: string;
  commercialUse?: boolean;
  priorityProcessing?: boolean;
  featured?: boolean;
  status: "active" | "inactive" | "archived";
  features?: string[];
  displayOrder?: number;
  badge?: string | null;
  subscriberCount?: number;
  createdAt?: string;
  updatedAt?: string;
};

type PlanStats = {
  totalPlans: number;
  activePlans: number;
  inactivePlans: number;
  archivedPlans: number;
  totalSubscribers: number;
  monthlyRevenue: number;
};

type PlanForm = {
  name: string;
  slug: string;
  description: string;
  monthlyPrice: string;
  yearlyPrice: string;
  currency: string;
  billingPeriod: "monthly" | "yearly" | "both";
  includedCredits: string;
  bonusCredits: string;
  maxConcurrentGenerations: string;
  maxImageResolution: string;
  videoDurationLimitSec: string;
  generationHistoryDays: string;
  savedPresets: boolean;
  approxVideosLabel: string;
  commercialUse: boolean;
  priorityProcessing: boolean;
  featured: boolean;
  status: "active" | "inactive" | "archived";
  featuresText: string;
  displayOrder: string;
  badge: string;
};

const emptyForm: PlanForm = {
  name: "",
  slug: "",
  description: "",
  monthlyPrice: "0",
  yearlyPrice: "",
  currency: "USD",
  billingPeriod: "monthly",
  includedCredits: "0",
  bonusCredits: "0",
  maxConcurrentGenerations: "1",
  maxImageResolution: "1024x1024",
  videoDurationLimitSec: "15",
  generationHistoryDays: "7",
  savedPresets: false,
  approxVideosLabel: "",
  commercialUse: true,
  priorityProcessing: false,
  featured: false,
  status: "active",
  featuresText: "",
  displayOrder: "0",
  badge: "",
};

const fieldClass =
  "h-11 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm outline-none transition-colors focus:border-slate-300 focus:bg-white focus-visible:ring-2 focus-visible:ring-slate-900/10";

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

function planToForm(plan: Plan): PlanForm {
  return {
    name: plan.name,
    slug: plan.slug,
    description: plan.description || "",
    monthlyPrice: String(plan.monthlyPrice),
    yearlyPrice: plan.yearlyPrice == null ? "" : String(plan.yearlyPrice),
    currency: plan.currency || "USD",
    billingPeriod: plan.billingPeriod || "monthly",
    includedCredits: String(plan.includedCredits),
    bonusCredits: String(plan.bonusCredits || 0),
    maxConcurrentGenerations: String(plan.maxConcurrentGenerations || 1),
    maxImageResolution: plan.maxImageResolution || "1024x1024",
    videoDurationLimitSec: String(plan.videoDurationLimitSec || 15),
    generationHistoryDays: String(plan.generationHistoryDays || 7),
    savedPresets: Boolean(plan.savedPresets),
    approxVideosLabel: plan.approxVideosLabel || "",
    commercialUse: Boolean(plan.commercialUse),
    priorityProcessing: Boolean(plan.priorityProcessing),
    featured: Boolean(plan.featured),
    status: plan.status,
    featuresText: (plan.features || []).join("\n"),
    displayOrder: String(plan.displayOrder || 0),
    badge: plan.badge || "",
  };
}

function statusBadge(status: string) {
  if (status === "active") return <Badge variant="success">Active</Badge>;
  if (status === "inactive") return <Badge variant="warning">Inactive</Badge>;
  return <Badge variant="secondary">Archived</Badge>;
}

export function PlansManager() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [stats, setStats] = useState<PlanStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [billingPeriod, setBillingPeriod] = useState("");

  const [formOpen, setFormOpen] = useState(false);
  const [viewOpen, setViewOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmAction, setConfirmAction] = useState<"inactive" | "active" | "archived" | null>(
    null,
  );
  const [selected, setSelected] = useState<Plan | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<PlanForm>(emptyForm);
  const [slugTouched, setSlugTouched] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (status) params.set("status", status);
      if (billingPeriod) params.set("billingPeriod", billingPeriod);
      if (q.trim()) params.set("q", q.trim());
      const res = await fetch(`/api/admin/plans?${params}`);
      const data = await res.json();
      if (!res.ok || !data.ok) {
        toast.error(data.error?.message || "Could not load plans.");
        return;
      }
      setPlans(data.plans || []);
      setStats(data.stats || null);
    } catch {
      toast.error("Could not load plans.");
    } finally {
      setLoading(false);
    }
  }, [status, billingPeriod, q]);

  useEffect(() => {
    const t = setTimeout(() => void load(), q ? 250 : 0);
    return () => clearTimeout(t);
  }, [load, q]);

  function openCreate() {
    setEditingId(null);
    setSelected(null);
    setForm(emptyForm);
    setSlugTouched(false);
    setFormOpen(true);
  }

  function openEdit(plan: Plan) {
    setEditingId(plan._id);
    setSelected(plan);
    setForm(planToForm(plan));
    setSlugTouched(true);
    setFormOpen(true);
  }

  function openView(plan: Plan) {
    setSelected(plan);
    setViewOpen(true);
  }

  function requestStatusChange(plan: Plan, next: "active" | "inactive" | "archived") {
    setSelected(plan);
    setConfirmAction(next);
    setConfirmOpen(true);
  }

  function validateForm() {
    if (form.name.trim().length < 2) {
      toast.error("Plan name is required.");
      return false;
    }
    if (!/^[a-z0-9-]+$/.test(form.slug.trim())) {
      toast.error("Slug must be lowercase letters, numbers, and hyphens.");
      return false;
    }
    if (!Number.isFinite(Number(form.monthlyPrice)) || Number(form.monthlyPrice) < 0) {
      toast.error("Enter a valid monthly price.");
      return false;
    }
    if (
      form.yearlyPrice !== "" &&
      (!Number.isFinite(Number(form.yearlyPrice)) || Number(form.yearlyPrice) < 0)
    ) {
      toast.error("Enter a valid yearly price.");
      return false;
    }
    if (!Number.isFinite(Number(form.includedCredits)) || Number(form.includedCredits) < 0) {
      toast.error("Enter valid included credits.");
      return false;
    }
    return true;
  }

  async function savePlan() {
    if (!validateForm()) return;
    setBusy(true);
    const payload = {
      name: form.name.trim(),
      slug: form.slug.trim().toLowerCase(),
      description: form.description.trim(),
      monthlyPrice: Number(form.monthlyPrice),
      yearlyPrice: form.yearlyPrice === "" ? null : Number(form.yearlyPrice),
      currency: form.currency.trim().toUpperCase() || "USD",
      billingPeriod: form.billingPeriod,
      includedCredits: Number(form.includedCredits),
      bonusCredits: Number(form.bonusCredits || 0),
      maxConcurrentGenerations: Number(form.maxConcurrentGenerations || 1),
      maxImageResolution: form.maxImageResolution.trim() || "1024x1024",
      videoDurationLimitSec: Number(form.videoDurationLimitSec || 15),
      generationHistoryDays: Number(form.generationHistoryDays || 7),
      savedPresets: form.savedPresets,
      approxVideosLabel: form.approxVideosLabel.trim(),
      commercialUse: form.commercialUse,
      priorityProcessing: form.priorityProcessing,
      featured: form.featured,
      status: form.status,
      features: form.featuresText
        .split("\n")
        .map((f) => f.trim())
        .filter(Boolean),
      displayOrder: Number(form.displayOrder || 0),
      badge: form.badge.trim() || null,
    };

    try {
      const res = await fetch(editingId ? `/api/admin/plans/${editingId}` : "/api/admin/plans", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        toast.error(data.error?.message || "Could not save plan.");
        return;
      }
      toast.success(editingId ? "Plan updated." : "Plan created.");
      setFormOpen(false);
      setEditingId(null);
      setForm(emptyForm);
      await load();
    } catch {
      toast.error("Could not save plan.");
    } finally {
      setBusy(false);
    }
  }

  async function confirmStatusChange() {
    if (!selected || !confirmAction) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/plans/${selected._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: confirmAction }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        toast.error(data.error?.message || "Update failed.");
        return;
      }
      toast.success(
        confirmAction === "active"
          ? "Plan activated."
          : confirmAction === "inactive"
            ? "Plan deactivated."
            : "Plan archived. Existing subscriptions keep their history.",
      );
      setConfirmOpen(false);
      setConfirmAction(null);
      await load();
    } catch {
      toast.error("Update failed.");
    } finally {
      setBusy(false);
    }
  }

  const statCards = [
    {
      label: "Total plans",
      value: stats?.totalPlans ?? 0,
      icon: Layers,
      tone: "border-l-slate-400 from-slate-300/40 text-slate-600",
    },
    {
      label: "Active plans",
      value: stats?.activePlans ?? 0,
      icon: CheckCircle2,
      tone: "border-l-emerald-500 from-emerald-300/45 text-emerald-600",
    },
    {
      label: "Inactive plans",
      value: stats?.inactivePlans ?? 0,
      icon: PauseCircle,
      tone: "border-l-amber-500 from-amber-300/50 text-amber-600",
    },
    {
      label: "Total subscribers",
      value: stats?.totalSubscribers ?? 0,
      icon: Users,
      tone: "border-l-sky-500 from-sky-300/45 text-sky-600",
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
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {statCards.map((card) => {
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

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search plans…"
              className="h-10 w-[min(280px,70vw)] rounded-full border-slate-200 bg-white pl-9"
            />
          </div>
          <select
            className="h-10 rounded-full border border-slate-200 bg-white px-3 text-[13px]"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="archived">Archived</option>
          </select>
          <select
            className="h-10 rounded-full border border-slate-200 bg-white px-3 text-[13px]"
            value={billingPeriod}
            onChange={(e) => setBillingPeriod(e.target.value)}
          >
            <option value="">All billing</option>
            <option value="monthly">Monthly</option>
            <option value="yearly">Yearly</option>
            <option value="both">Both</option>
          </select>
        </div>
        <Button variant="primary" className="rounded-full" onClick={openCreate}>
          <Plus className="size-4" />
          Create plan
        </Button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-sm">
        {loading ? (
          <div className="grid gap-2 p-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-14 w-full" />
            ))}
          </div>
        ) : plans.length === 0 ? (
          <div className="grid place-items-center gap-3 px-6 py-16 text-center">
            <div className="grid size-12 place-items-center rounded-full bg-slate-100 text-slate-500">
              <Layers className="size-5" />
            </div>
            <div>
              <div className="text-[15px] font-medium text-slate-900">No plans yet</div>
              <p className="mt-1 max-w-sm text-[13.5px] text-muted-foreground">
                Create your first plan manually. Nothing is seeded — public pricing only shows
                active plans you publish.
              </p>
            </div>
            <Button variant="primary" className="rounded-full" onClick={openCreate}>
              <Plus className="size-4" />
              Create plan
            </Button>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="bg-muted-bg">Plan</TableHead>
                <TableHead className="bg-muted-bg">Pricing</TableHead>
                <TableHead className="bg-muted-bg">Credits</TableHead>
                <TableHead className="bg-muted-bg">Billing</TableHead>
                <TableHead className="bg-muted-bg">Subscribers</TableHead>
                <TableHead className="bg-muted-bg">Status</TableHead>
                <TableHead className="bg-muted-bg text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {plans.map((plan) => (
                <TableRow key={plan._id}>
                  <TableCell>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium text-slate-900">{plan.name}</span>
                        {plan.featured ? <Badge>Featured</Badge> : null}
                        {plan.badge ? <Badge variant="secondary">{plan.badge}</Badge> : null}
                      </div>
                      <div className="truncate text-[12px] text-muted-foreground">{plan.slug}</div>
                    </div>
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {plan.currency} {plan.monthlyPrice}
                    <span className="text-muted-foreground">/mo</span>
                    {plan.yearlyPrice != null ? (
                      <div className="text-[12px] text-muted-foreground">
                        {plan.currency} {plan.yearlyPrice}/yr
                      </div>
                    ) : null}
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {plan.includedCredits.toLocaleString()}
                    {(plan.bonusCredits || 0) > 0 ? (
                      <span className="text-muted-foreground">
                        {" "}
                        +{(plan.bonusCredits || 0).toLocaleString()}
                      </span>
                    ) : null}
                  </TableCell>
                  <TableCell className="capitalize">{plan.billingPeriod}</TableCell>
                  <TableCell className="tabular-nums">{plan.subscriberCount ?? 0}</TableCell>
                  <TableCell>{statusBadge(plan.status)}</TableCell>
                  <TableCell>
                    <div className="flex flex-wrap justify-end gap-1.5">
                      <Button
                        size="sm"
                        variant="outline"
                        className="rounded-lg"
                        onClick={() => openView(plan)}
                      >
                        <Eye className="size-3.5" />
                        View
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="rounded-lg"
                        onClick={() => openEdit(plan)}
                      >
                        <Pencil className="size-3.5" />
                        Edit
                      </Button>
                      {plan.status !== "active" ? (
                        <Button
                          size="sm"
                          variant="secondary"
                          className="rounded-lg"
                          onClick={() => requestStatusChange(plan, "active")}
                        >
                          <Power className="size-3.5" />
                          Activate
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="secondary"
                          className="rounded-lg"
                          onClick={() => requestStatusChange(plan, "inactive")}
                        >
                          <PauseCircle className="size-3.5" />
                          Deactivate
                        </Button>
                      )}
                      {plan.status !== "archived" ? (
                        <Button
                          size="sm"
                          variant="danger"
                          className="rounded-lg"
                          onClick={() => requestStatusChange(plan, "archived")}
                        >
                          <Archive className="size-3.5" />
                          Archive
                        </Button>
                      ) : null}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      {/* Create / Edit modal */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="flex max-h-[90dvh] w-[min(760px,calc(100%-1.5rem))] flex-col overflow-hidden p-0">
          <div className="border-b border-slate-200 px-6 pb-4 pt-6">
            <DialogIcon tone="brand" className="mb-3">
              <Coins className="size-5" />
            </DialogIcon>
            <DialogHeader className="mb-0">
              <DialogTitle>{editingId ? "Edit plan" : "Create plan"}</DialogTitle>
              <DialogDescription>
                {editingId
                  ? "Update every plan field. Active plans appear on the public pricing page."
                  : "Define pricing, credits, limits, and features. Nothing is seeded — you create every plan."}
              </DialogDescription>
            </DialogHeader>
          </div>

          <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
            <section className="grid gap-3">
              <SectionTitle>Basics</SectionTitle>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Plan name">
                  <Input
                    className={fieldClass}
                    value={form.name}
                    onChange={(e) => {
                      const name = e.target.value;
                      setForm((prev) => ({
                        ...prev,
                        name,
                        slug: slugTouched ? prev.slug : slugify(name),
                      }));
                    }}
                    placeholder="e.g. Pro"
                  />
                </Field>
                <Field label="Slug">
                  <Input
                    className={fieldClass}
                    value={form.slug}
                    onChange={(e) => {
                      setSlugTouched(true);
                      setForm({ ...form, slug: slugify(e.target.value) });
                    }}
                    placeholder="pro"
                  />
                </Field>
              </div>
              <Field label="Description">
                <Textarea
                  className="min-h-24 rounded-xl border-slate-200 bg-slate-50 focus:bg-white"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Short plan summary shown on pricing."
                />
              </Field>
              <div className="grid gap-3 sm:grid-cols-3">
                <Field label="Badge">
                  <Input
                    className={fieldClass}
                    value={form.badge}
                    onChange={(e) => setForm({ ...form, badge: e.target.value })}
                    placeholder="Most popular"
                  />
                </Field>
                <Field label="Display order">
                  <Input
                    type="number"
                    className={fieldClass}
                    value={form.displayOrder}
                    onChange={(e) => setForm({ ...form, displayOrder: e.target.value })}
                  />
                </Field>
                <Field label="Status">
                  <select
                    className={cn(fieldClass, "w-full")}
                    value={form.status}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        status: e.target.value as PlanForm["status"],
                      })
                    }
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                    <option value="archived">Archived</option>
                  </select>
                </Field>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3">
                <div>
                  <div className="text-[13.5px] font-medium text-slate-900">Featured plan</div>
                  <div className="text-[12.5px] text-slate-500">Highlight on public pricing</div>
                </div>
                <Switch
                  checked={form.featured}
                  onCheckedChange={(v) => setForm({ ...form, featured: v })}
                />
              </div>
            </section>

            <section className="grid gap-3">
              <SectionTitle>Pricing</SectionTitle>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Currency">
                  <Input
                    className={fieldClass}
                    value={form.currency}
                    onChange={(e) => setForm({ ...form, currency: e.target.value.toUpperCase() })}
                  />
                </Field>
                <Field label="Billing period">
                  <select
                    className={cn(fieldClass, "w-full")}
                    value={form.billingPeriod}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        billingPeriod: e.target.value as PlanForm["billingPeriod"],
                      })
                    }
                  >
                    <option value="monthly">Monthly</option>
                    <option value="yearly">Yearly</option>
                    <option value="both">Both</option>
                  </select>
                </Field>
                <Field label="Monthly price">
                  <Input
                    type="number"
                    min={0}
                    step="0.01"
                    className={fieldClass}
                    value={form.monthlyPrice}
                    onChange={(e) => setForm({ ...form, monthlyPrice: e.target.value })}
                  />
                </Field>
                <Field label="Yearly price (optional)">
                  <Input
                    type="number"
                    min={0}
                    step="0.01"
                    className={fieldClass}
                    value={form.yearlyPrice}
                    onChange={(e) => setForm({ ...form, yearlyPrice: e.target.value })}
                    placeholder="Leave empty if N/A"
                  />
                </Field>
              </div>
            </section>

            <section className="grid gap-3">
              <SectionTitle>Credits</SectionTitle>
              <div className="grid gap-3 sm:grid-cols-3">
                <Field label="Included credits / month">
                  <Input
                    type="number"
                    min={0}
                    className={fieldClass}
                    value={form.includedCredits}
                    onChange={(e) => setForm({ ...form, includedCredits: e.target.value })}
                  />
                </Field>
                <Field label="Bonus credits">
                  <Input
                    type="number"
                    min={0}
                    className={fieldClass}
                    value={form.bonusCredits}
                    onChange={(e) => setForm({ ...form, bonusCredits: e.target.value })}
                  />
                </Field>
                <Field label="Approx videos label">
                  <Input
                    className={fieldClass}
                    value={form.approxVideosLabel}
                    onChange={(e) => setForm({ ...form, approxVideosLabel: e.target.value })}
                    placeholder="≈ 51 videos"
                  />
                </Field>
              </div>
            </section>

            <section className="grid gap-3">
              <SectionTitle>Generation limits</SectionTitle>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <Field label="Generations at once">
                  <Input
                    type="number"
                    min={1}
                    className={fieldClass}
                    value={form.maxConcurrentGenerations}
                    onChange={(e) =>
                      setForm({ ...form, maxConcurrentGenerations: e.target.value })
                    }
                  />
                </Field>
                <Field label="History (days)">
                  <Input
                    type="number"
                    min={1}
                    className={fieldClass}
                    value={form.generationHistoryDays}
                    onChange={(e) => setForm({ ...form, generationHistoryDays: e.target.value })}
                  />
                </Field>
                <Field label="Max image resolution">
                  <Input
                    className={fieldClass}
                    value={form.maxImageResolution}
                    onChange={(e) => setForm({ ...form, maxImageResolution: e.target.value })}
                    placeholder="1024x1024"
                  />
                </Field>
                <Field label="Video duration limit (sec)">
                  <Input
                    type="number"
                    min={1}
                    className={fieldClass}
                    value={form.videoDurationLimitSec}
                    onChange={(e) => setForm({ ...form, videoDurationLimitSec: e.target.value })}
                  />
                </Field>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <ToggleRow
                  title="Commercial use"
                  description="Paid plans include commercial rights"
                  checked={form.commercialUse}
                  onCheckedChange={(v) => setForm({ ...form, commercialUse: v })}
                />
                <ToggleRow
                  title="Priority queue"
                  description="Priority / highest generation queue"
                  checked={form.priorityProcessing}
                  onCheckedChange={(v) => setForm({ ...form, priorityProcessing: v })}
                />
                <ToggleRow
                  title="Saved presets"
                  description="Saved generation presets"
                  checked={form.savedPresets}
                  onCheckedChange={(v) => setForm({ ...form, savedPresets: v })}
                />
              </div>
            </section>

            <section className="grid gap-3">
              <SectionTitle>Features</SectionTitle>
              <Field label="Feature list (one per line)">
                <Textarea
                  className="min-h-32 rounded-xl border-slate-200 bg-slate-50 focus:bg-white"
                  value={form.featuresText}
                  onChange={(e) => setForm({ ...form, featuresText: e.target.value })}
                  placeholder={"e.g.\nAccess to all models\nCommercial license\nPriority support"}
                />
              </Field>
            </section>
          </div>

          <div className="border-t border-slate-200 bg-white px-6 py-4">
            <DialogFooter className="mt-0 sm:grid sm:grid-cols-2">
              <Button
                variant="outline"
                className="w-full rounded-xl border-slate-200 bg-white"
                disabled={busy}
                onClick={() => setFormOpen(false)}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                className="w-full rounded-xl"
                disabled={busy}
                onClick={() => void savePlan()}
              >
                {busy ? "Saving…" : editingId ? "Save changes" : "Create plan"}
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>

      {/* View modal */}
      <Dialog open={viewOpen} onOpenChange={setViewOpen}>
        <DialogContent className="w-[min(520px,calc(100%-1.5rem))]">
          <DialogIcon tone="neutral">
            <Eye className="size-5" />
          </DialogIcon>
          <DialogHeader>
            <DialogTitle>{selected?.name || "Plan details"}</DialogTitle>
            <DialogDescription>
              Read-only snapshot of this plan. Use Edit to change fields.
            </DialogDescription>
          </DialogHeader>
          {selected ? (
            <div className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-[13.5px]">
              <DetailRow label="Slug" value={selected.slug} />
              <DetailRow label="Status" value={selected.status} />
              <DetailRow
                label="Pricing"
                value={`${selected.currency} ${selected.monthlyPrice}/mo${
                  selected.yearlyPrice != null
                    ? ` · ${selected.currency} ${selected.yearlyPrice}/yr`
                    : ""
                }`}
              />
              <DetailRow
                label="Credits"
                value={`${selected.includedCredits.toLocaleString()} + ${(selected.bonusCredits || 0).toLocaleString()} bonus`}
              />
              <DetailRow label="Billing" value={selected.billingPeriod} />
              <DetailRow label="Subscribers" value={String(selected.subscriberCount ?? 0)} />
              <DetailRow
                label="Limits"
                value={`${selected.maxConcurrentGenerations || 1} concurrent · ${selected.maxImageResolution || "—"} · ${selected.videoDurationLimitSec || 15}s video`}
              />
              <DetailRow
                label="Capabilities"
                value={[
                  selected.commercialUse ? "Commercial" : null,
                  selected.priorityProcessing ? "Priority" : null,
                  selected.featured ? "Featured" : null,
                ]
                  .filter(Boolean)
                  .join(" · ") || "—"}
              />
              {(selected.features || []).length ? (
                <div>
                  <div className="text-[12px] font-medium uppercase tracking-wide text-slate-500">
                    Features
                  </div>
                  <ul className="mt-1 list-disc space-y-1 pl-4 text-slate-800">
                    {(selected.features || []).map((f) => (
                      <li key={f}>{f}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          ) : null}
          <DialogFooter className="sm:grid sm:grid-cols-2">
            <Button
              variant="outline"
              className="w-full rounded-xl"
              onClick={() => setViewOpen(false)}
            >
              Close
            </Button>
            <Button
              variant="primary"
              className="w-full rounded-xl"
              onClick={() => {
                if (!selected) return;
                setViewOpen(false);
                openEdit(selected);
              }}
            >
              Edit plan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirm status */}
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogIcon
            tone={
              confirmAction === "archived"
                ? "danger"
                : confirmAction === "inactive"
                  ? "warning"
                  : "success"
            }
          >
            {confirmAction === "archived" ? (
              <AlertTriangle className="size-5" />
            ) : confirmAction === "inactive" ? (
              <PauseCircle className="size-5" />
            ) : (
              <CheckCircle2 className="size-5" />
            )}
          </DialogIcon>
          <DialogHeader>
            <DialogTitle>
              {confirmAction === "archived"
                ? "Archive this plan?"
                : confirmAction === "inactive"
                  ? "Deactivate this plan?"
                  : "Activate this plan?"}
            </DialogTitle>
            <DialogDescription>
              {confirmAction === "archived"
                ? "Archived plans leave public pricing but keep existing subscription history intact."
                : confirmAction === "inactive"
                  ? "Inactive plans are hidden from public pricing. Existing subscribers are not removed."
                  : "Active plans appear on the public pricing page automatically."}
            </DialogDescription>
          </DialogHeader>
          {selected ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-[13.5px]">
              <div className="font-medium text-slate-900">{selected.name}</div>
              <div className="text-slate-500">{selected.slug}</div>
            </div>
          ) : null}
          <DialogFooter className="sm:grid sm:grid-cols-2">
            <Button
              variant="outline"
              className="w-full rounded-xl"
              disabled={busy}
              onClick={() => setConfirmOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant={confirmAction === "archived" ? "destructive" : "primary"}
              className="w-full rounded-xl"
              disabled={busy}
              onClick={() => void confirmStatusChange()}
            >
              {busy ? "Saving…" : "Confirm"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="text-[12px] font-semibold uppercase tracking-[0.08em] text-slate-400">
      {children}
    </h3>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1.5">
      <Label className="text-[12.5px] text-slate-500">{label}</Label>
      {children}
    </div>
  );
}

function ToggleRow({
  title,
  description,
  checked,
  onCheckedChange,
}: {
  title: string;
  description: string;
  checked: boolean;
  onCheckedChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3">
      <div>
        <div className="text-[13.5px] font-medium text-slate-900">{title}</div>
        <div className="text-[12.5px] text-slate-500">{description}</div>
      </div>
      <Switch checked={checked} onCheckedChange={onCheckedChange} />
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <span className="text-slate-500">{label}</span>
      <span className="max-w-[65%] text-right font-medium capitalize text-slate-900">{value}</span>
    </div>
  );
}
