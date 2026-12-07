"use client";

import {
  Archive,
  CheckCircle2,
  Mail,
  MessageSquareText,
  Search,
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

type ContactRow = {
  _id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: string;
  notes?: string;
  createdAt: string;
  handledAt?: string | null;
};

type Stats = {
  new: number;
  read: number;
  replied: number;
  archived: number;
  total: number;
};

function statusBadge(status: string) {
  if (status === "new") return <Badge variant="warning">New</Badge>;
  if (status === "read") return <Badge variant="secondary">Read</Badge>;
  if (status === "replied") return <Badge variant="success">Replied</Badge>;
  if (status === "archived") return <Badge variant="outline">Archived</Badge>;
  return <Badge variant="secondary">{status}</Badge>;
}

function formatWhen(value: string) {
  return new Date(value).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export function ContactsTable() {
  const [rows, setRows] = useState<ContactRow[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [selected, setSelected] = useState<ContactRow | null>(null);
  const [notes, setNotes] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" });
      if (q.trim()) params.set("q", q.trim());
      if (status) params.set("status", status);
      const res = await fetch(`/api/admin/contacts?${params}`);
      const data = await res.json();
      if (!res.ok || !data.ok) {
        toast.error(data.error?.message || "Could not load contacts.");
        return;
      }
      setRows(data.items || []);
      setStats(data.stats || null);
      setTotal(data.total || 0);
    } catch {
      toast.error("Could not load contacts.");
    } finally {
      setLoading(false);
    }
  }, [page, q, status]);

  useEffect(() => {
    const t = setTimeout(() => void load(), q ? 250 : 0);
    return () => clearTimeout(t);
  }, [load, q]);

  const pages = Math.max(1, Math.ceil(total / 20));

  function openRow(row: ContactRow) {
    setSelected(row);
    setNotes(row.notes || "");
    if (row.status === "new") {
      void updateStatus(row._id, "read", row.notes || "", false);
    }
  }

  async function updateStatus(
    id: string,
    nextStatus: string,
    nextNotes = notes,
    close = true,
  ) {
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/contacts/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus, notes: nextNotes }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        toast.error(data.error?.message || "Update failed.");
        return;
      }
      toast.success(`Marked as ${nextStatus}.`);
      if (close) setSelected(null);
      await load();
    } catch {
      toast.error("Update failed.");
    } finally {
      setBusy(false);
    }
  }

  const cards = [
    { label: "New", value: stats?.new ?? 0, icon: Mail, tone: "border-l-amber-500" },
    { label: "Read", value: stats?.read ?? 0, icon: MessageSquareText, tone: "border-l-sky-500" },
    {
      label: "Replied",
      value: stats?.replied ?? 0,
      icon: CheckCircle2,
      tone: "border-l-emerald-500",
    },
    { label: "Archived", value: stats?.archived ?? 0, icon: Archive, tone: "border-l-slate-400" },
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
            placeholder="Search name, email, subject…"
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
          <option value="new">New</option>
          <option value="read">Read</option>
          <option value="replied">Replied</option>
          <option value="archived">Archived</option>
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
              <Mail className="size-5" />
            </div>
            <div className="text-[15px] font-medium text-slate-900">No contact messages</div>
            <p className="max-w-sm text-[13.5px] text-muted-foreground">
              Submissions from the public contact page will appear here.
            </p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="bg-muted-bg">From</TableHead>
                <TableHead className="bg-muted-bg">Subject</TableHead>
                <TableHead className="bg-muted-bg">Status</TableHead>
                <TableHead className="bg-muted-bg">Received</TableHead>
                <TableHead className="bg-muted-bg text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row._id}>
                  <TableCell>
                    <div className="font-medium text-slate-900">{row.name}</div>
                    <div className="text-[12.5px] text-muted-foreground">{row.email}</div>
                  </TableCell>
                  <TableCell>
                    <div className="max-w-[280px] truncate font-medium text-slate-800">
                      {row.subject}
                    </div>
                    <div className="mt-0.5 max-w-[280px] truncate text-[12.5px] text-muted-foreground">
                      {row.message}
                    </div>
                  </TableCell>
                  <TableCell>{statusBadge(row.status)}</TableCell>
                  <TableCell className="whitespace-nowrap text-[13px] text-slate-600">
                    {formatWhen(row.createdAt)}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      size="sm"
                      variant="outline"
                      className="rounded-full"
                      onClick={() => openRow(row)}
                    >
                      Open
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      <div className="flex items-center justify-between text-[13px] text-muted-foreground">
        <span>
          {total} message{total === 1 ? "" : "s"}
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

      <Dialog open={Boolean(selected)} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent className="w-[min(520px,calc(100%-1.5rem))]">
          <DialogIcon tone="neutral">
            <Mail className="size-5" />
          </DialogIcon>
          <DialogHeader>
            <DialogTitle>{selected?.subject}</DialogTitle>
            <DialogDescription>
              {selected?.name} · {selected?.email} · {selected ? formatWhen(selected.createdAt) : ""}
            </DialogDescription>
          </DialogHeader>
          {selected ? (
            <div className="grid gap-3">
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-[13.5px] leading-relaxed text-slate-700 whitespace-pre-wrap">
                {selected.message}
              </div>
              <div className="grid gap-1.5">
                <label className="text-[12.5px] text-slate-500">Internal notes</label>
                <Textarea
                  className="min-h-24 rounded-xl border-slate-200 bg-slate-50 text-slate-900 focus:bg-white focus-visible:border-slate-300 focus-visible:ring-slate-900/10"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Add handling notes…"
                />
              </div>
            </div>
          ) : null}
          <DialogFooter className="sm:flex-wrap sm:justify-between">
            <Button
              variant="outline"
              className="rounded-xl"
              disabled={busy || !selected}
              onClick={() => selected && void updateStatus(selected._id, "archived")}
            >
              Archive
            </Button>
            <div className="flex gap-2">
              <Button
                variant="outline"
                className="rounded-xl"
                disabled={busy || !selected}
                onClick={() => selected && void updateStatus(selected._id, "read")}
              >
                Mark read
              </Button>
              <Button
                variant="primary"
                className="rounded-xl"
                disabled={busy || !selected}
                onClick={() => selected && void updateStatus(selected._id, "replied")}
              >
                Mark replied
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
