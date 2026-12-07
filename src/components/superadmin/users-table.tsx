"use client";

import Link from "next/link";
import { Settings2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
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

type AdminUserRow = {
  id: string;
  email: string;
  username: string;
  name: string;
  role: string;
  accountStatus: string;
  creditBalance: number;
  currentPlan: string | null;
  createdAt: string;
  lastLoginAt: string | null;
};

const selectClass =
  "h-9 rounded-[10px] border border-input bg-card px-3 text-[13.5px] text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring";

export function UsersTable() {
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [role, setRole] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "20",
      });
      if (q) params.set("q", q);
      if (status) params.set("status", status);
      if (role) params.set("role", role);
      const res = await fetch(`/api/admin/users?${params}`);
      const data = await res.json();
      if (!res.ok || !data.ok) {
        toast.error(data.error?.message || "Could not load users.");
        return;
      }
      setUsers(data.users || []);
      setTotal(data.total || 0);
    } catch {
      toast.error("Could not load users.");
    } finally {
      setLoading(false);
    }
  }, [page, q, status, role]);

  useEffect(() => {
    void load();
  }, [load]);

  const pages = Math.max(1, Math.ceil(total / 20));

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <Input
          className="h-9 w-[min(280px,100%)] rounded-[10px] bg-card"
          placeholder="Search users…"
          value={q}
          onChange={(e) => {
            setPage(1);
            setQ(e.target.value);
          }}
        />
        <select
          className={selectClass}
          value={status}
          onChange={(e) => {
            setPage(1);
            setStatus(e.target.value);
          }}
        >
          <option value="">All statuses</option>
          <option value="active">Active</option>
          <option value="disabled">Disabled</option>
        </select>
        <select
          className={selectClass}
          value={role}
          onChange={(e) => {
            setPage(1);
            setRole(e.target.value);
          }}
        >
          <option value="">All roles</option>
          <option value="user">USER</option>
          <option value="admin">ADMIN</option>
        </select>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        {loading ? (
          <div className="grid gap-2 p-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : users.length === 0 ? (
          <div className="grid place-items-center px-5 py-12 text-center text-sm text-muted-foreground">
            No users match your filters.
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="bg-muted-bg">User</TableHead>
                <TableHead className="bg-muted-bg">Role</TableHead>
                <TableHead className="bg-muted-bg">Status</TableHead>
                <TableHead className="bg-muted-bg">Plan</TableHead>
                <TableHead className="bg-muted-bg">Credits</TableHead>
                <TableHead className="bg-muted-bg">Registered</TableHead>
                <TableHead className="bg-muted-bg">Last login</TableHead>
                <TableHead className="bg-muted-bg" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((user) => (
                <TableRow key={user.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar className="size-9">
                        <AvatarFallback>
                          {(user.username || user.name || "U").slice(0, 2).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <div className="truncate font-medium">{user.name || user.username}</div>
                        <div className="truncate text-xs text-muted-foreground">{user.email}</div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary">{user.role}</Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={user.accountStatus === "active" ? "success" : "danger"}>
                      {user.accountStatus}
                    </Badge>
                  </TableCell>
                  <TableCell>{user.currentPlan || "—"}</TableCell>
                  <TableCell className="tabular-nums">{user.creditBalance}</TableCell>
                  <TableCell>{new Date(user.createdAt).toLocaleDateString()}</TableCell>
                  <TableCell>
                    {user.lastLoginAt
                      ? new Date(user.lastLoginAt).toLocaleDateString()
                      : "—"}
                  </TableCell>
                  <TableCell>
                    <Button variant="outline" size="icon" className="size-9" asChild>
                      <Link href={`/admin/users/${user.id}`} aria-label={`Manage ${user.email}`}>
                        <Settings2 className="size-4" />
                      </Link>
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
    </div>
  );
}
