"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export function SimpleResourcePage({
  endpoint,
  empty,
  renderRow,
  filters,
}: {
  endpoint: string;
  empty: string;
  renderRow: (item: Record<string, unknown>) => React.ReactNode;
  filters?: React.ReactNode;
}) {
  const [items, setItems] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);
  const [raw, setRaw] = useState<Record<string, unknown>>({});

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(endpoint);
      const data = await res.json();
      if (!res.ok || !data.ok) {
        toast.error(data.error?.message || "Failed to load.");
        return;
      }
      setRaw(data);
      const list =
        data.payments ||
        data.subscriptions ||
        data.items ||
        data.wallets ||
        data.notifications ||
        data.logs ||
        [];
      setItems(list);
    } catch {
      toast.error("Failed to load.");
    } finally {
      setLoading(false);
    }
  }, [endpoint]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="grid gap-4">
      {filters}
      {loading ? (
        <div className="grid gap-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-14 w-full" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="grid place-items-center rounded-2xl border border-border bg-card px-5 py-12 text-center text-sm text-muted-foreground">
          {empty}
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border bg-card">
          <div className="divide-y divide-border">
            {items.map((item, idx) => (
              <div key={String(item._id || item.id || idx)} className="p-4">
                {renderRow(item)}
              </div>
            ))}
          </div>
        </div>
      )}
      {"totalCreditsIssued" in raw ? (
        <p className="text-[13px] text-muted-foreground">
          Total credits issued: {String(raw.totalCreditsIssued)}
        </p>
      ) : null}
      <Button variant="secondary" size="sm" onClick={() => void load()}>
        Refresh
      </Button>
    </div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const variant =
    status === "approved" || status === "active" || status === "sent"
      ? "success"
      : status === "rejected" || status === "disabled" || status === "cancelled"
        ? "danger"
        : status === "pending"
          ? "warning"
          : "secondary";
  return <Badge variant={variant as "success"}>{status}</Badge>;
}
