"use client";

import { useCallback, useEffect, useState } from "react";

type AdminUser = {
  id: string;
  email: string;
  username: string;
  role: "user" | "admin";
};

export function AdminUsersPanel() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    const res = await fetch("/api/admin/users");
    const data = (await res.json()) as {
      ok?: boolean;
      users?: AdminUser[];
      error?: { message?: string };
    };
    if (!res.ok || !data.ok) {
      setError(data.error?.message || "Could not load users.");
      return;
    }
    setUsers(data.users ?? []);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function setRole(userId: string, role: "user" | "admin") {
    setBusyId(userId);
    setError(null);
    try {
      const res = await fetch(`/api/admin/users/${userId}/role`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: { message?: string } };
      if (!res.ok || !data.ok) {
        setError(data.error?.message || "Role update failed.");
        return;
      }
      await load();
    } catch {
      setError("Role update failed.");
    } finally {
      setBusyId(null);
    }
  }

  if (error && users.length === 0) {
    return <p className="text-[13.5px] text-[var(--st-fail)]">{error}</p>;
  }

  return (
    <div className="space-y-3">
      {error ? <p className="text-[13.5px] text-[var(--st-fail)]">{error}</p> : null}
      {users.length === 0 ? (
        <p className="text-[13.5px] text-muted">No users yet.</p>
      ) : (
        <ul className="divide-y divide-[var(--line)] rounded-[12px] border border-[var(--line)]">
          {users.map((user) => (
            <li
              key={user.id}
              className="flex flex-wrap items-center justify-between gap-3 px-3 py-3 text-[13.5px]"
            >
              <div className="min-w-0">
                <div className="font-medium text-ink">{user.username}</div>
                <div className="truncate text-muted">{user.email}</div>
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded-full border border-[var(--line-2)] px-2 py-0.5 text-[12px] uppercase tracking-wide text-muted">
                  {user.role}
                </span>
                {user.role === "user" ? (
                  <button
                    type="button"
                    className="rounded-[10px] bg-[var(--ink)] px-3 py-1.5 text-[12.5px] font-medium text-[var(--on-ink)] disabled:opacity-50"
                    disabled={busyId === user.id}
                    onClick={() => void setRole(user.id, "admin")}
                  >
                    Promote
                  </button>
                ) : (
                  <button
                    type="button"
                    className="rounded-[10px] border border-[var(--line-2)] px-3 py-1.5 text-[12.5px] text-ink disabled:opacity-50"
                    disabled={busyId === user.id}
                    onClick={() => void setRole(user.id, "user")}
                  >
                    Demote
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
