"use client";

import { useEffect, useState } from "react";

import { EmptyState } from "@/components/app/empty-state";

type Generation = {
  id: string;
  type: string;
  status: string;
  modelSlug: string;
  safeErrorMessage?: string;
};

export default function HistoryPage() {
  const [items, setItems] = useState<Generation[]>([]);

  useEffect(() => {
    void (async () => {
      const response = await fetch("/api/generations");
      const data = await response.json();
      if (response.ok && data.ok) setItems(data.generations ?? []);
    })();
  }, []);

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-[28px] font-medium tracking-[-0.03em]">Generation History</h1>
      <div className="mt-6">
        {items.length === 0 ? (
          <EmptyState
            title="Your generation history is empty."
            description="Successful and failed jobs appear here with honest statuses — never fabricated results."
            actionHref="/app/director"
            actionLabel="Open Director"
          />
        ) : (
          <ul className="space-y-2">
            {items.map((item) => (
              <li
                key={item.id}
                className="rounded-[14px] border border-[var(--line)] bg-[var(--s2)] px-4 py-3"
              >
                <p className="text-[14px] font-medium">
                  {item.type} · {item.status}
                </p>
                <p className="text-[12px] text-faint">{item.modelSlug}</p>
                {item.safeErrorMessage ? (
                  <p className="mt-1 text-[13px] text-[var(--st-fail)]">{item.safeErrorMessage}</p>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
