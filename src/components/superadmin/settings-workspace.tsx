"use client";

import {
  AtSign,
  Camera,
  CheckCircle2,
  Globe2,
  Lock,
  Mail,
  Pencil,
  Save,
  Shield,
  UserRound,
  X,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

type Profile = {
  id: string;
  email: string;
  name: string;
  username: string;
  avatarUrl: string | null;
  role: string;
  accountStatus: string;
  emailVerifiedAt: string | null;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
};

const fieldClass =
  "h-11 rounded-xl border-slate-200 bg-slate-50 text-slate-900 caret-slate-900 placeholder:text-slate-400 focus:bg-white focus-visible:border-slate-300 focus-visible:ring-slate-900/10 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500 disabled:opacity-100";

function formatDate(value?: string | null) {
  if (!value) return "—";
  return new Date(value).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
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
    <div className="flex items-start gap-3 rounded-xl border border-slate-200/80 bg-white px-3.5 py-3">
      <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-600">
        <Icon className="size-3.5" />
      </span>
      <div className="min-w-0">
        <div className="text-[11.5px] font-medium uppercase tracking-wide text-slate-500">
          {label}
        </div>
        <div className="mt-0.5 truncate text-[13.5px] font-medium text-slate-900">{value}</div>
      </div>
    </div>
  );
}

export function SettingsWorkspace() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [r2Configured, setR2Configured] = useState(false);
  const [editing, setEditing] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [draft, setDraft] = useState({ name: "", username: "", avatarUrl: "" as string | null });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const profileRes = await fetch("/api/admin/profile");
      const profileData = await profileRes.json();

      if (!profileRes.ok || !profileData.ok) {
        toast.error(profileData.error?.message || "Could not load profile.");
        return;
      }

      const nextProfile = profileData.profile as Profile;
      setProfile(nextProfile);
      setDraft({
        name: nextProfile.name,
        username: nextProfile.username,
        avatarUrl: nextProfile.avatarUrl,
      });
      setR2Configured(Boolean(profileData.storage?.r2Configured));
    } catch {
      toast.error("Could not load profile.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function startEdit() {
    if (!profile) return;
    setDraft({
      name: profile.name,
      username: profile.username,
      avatarUrl: profile.avatarUrl,
    });
    setEditing(true);
  }

  function cancelEdit() {
    if (!profile) return;
    setDraft({
      name: profile.name,
      username: profile.username,
      avatarUrl: profile.avatarUrl,
    });
    setEditing(false);
  }

  async function saveProfile() {
    setSavingProfile(true);
    try {
      const res = await fetch("/api/admin/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: draft.name.trim(),
          username: draft.username.trim().toLowerCase(),
          avatarUrl: draft.avatarUrl || null,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        toast.error(data.error?.message || "Could not save profile.");
        return;
      }
      const next = data.profile as Profile;
      setProfile(next);
      setDraft({
        name: next.name,
        username: next.username,
        avatarUrl: next.avatarUrl,
      });
      setEditing(false);
      toast.success("Profile saved.");
    } catch {
      toast.error("Could not save profile.");
    } finally {
      setSavingProfile(false);
    }
  }

  async function onAvatarSelected(file: File | null) {
    if (!file || !editing) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Choose an image file.");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      toast.error("Avatar must be under 8MB.");
      return;
    }
    if (!r2Configured) {
      toast.error("R2 storage is not configured yet.");
      return;
    }

    setUploadingAvatar(true);
    try {
      const presignRes = await fetch("/api/assets/upload-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "image",
          mimeType: file.type,
          sizeBytes: file.size,
          filename: file.name,
        }),
      });
      const presign = await presignRes.json();
      if (!presignRes.ok || !presign.ok) {
        toast.error(presign.error?.message || "Could not start upload.");
        return;
      }
      if (presign.unavailable) {
        toast.error(presign.message || "File storage is not configured.");
        return;
      }

      const put = await fetch(presign.upload.url as string, {
        method: "PUT",
        headers: { "Content-Type": file.type },
        body: file,
      });
      if (!put.ok) {
        toast.error("Avatar upload failed.");
        return;
      }

      const publicUrl = (presign.upload.publicUrl as string | null) || null;
      if (!publicUrl) {
        toast.error("Upload succeeded, but no public URL is configured (R2_PUBLIC_BASE_URL).");
        return;
      }

      setDraft((prev) => ({ ...prev, avatarUrl: publicUrl }));
      toast.success("Avatar uploaded. Save changes to apply.");
    } catch {
      toast.error("Avatar upload failed.");
    } finally {
      setUploadingAvatar(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  if (loading || !profile) {
    return (
      <div className="grid gap-5 lg:grid-cols-[0.95fr_1.15fr]">
        <Skeleton className="h-[520px] w-full rounded-2xl" />
        <Skeleton className="h-[360px] w-full rounded-2xl" />
      </div>
    );
  }

  const displayName = editing ? draft.name : profile.name;
  const displayAvatar = editing ? draft.avatarUrl : profile.avatarUrl;
  const initials = (displayName || profile.username || "AD").slice(0, 2).toUpperCase();

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[0.95fr_1.15fr]">
      {/* LEFT — profile showcase */}
      <Card className="overflow-hidden border-border/80 shadow-sm lg:sticky lg:top-20">
        <div className="relative border-b border-border/70 bg-slate-950 px-6 pb-16 pt-6 text-white">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.14),transparent_42%)]" />
          <div className="relative flex items-center justify-between gap-3">
            <div className="text-[12px] font-medium uppercase tracking-[0.08em] text-white/55">
              Admin profile
            </div>
            <Badge className="border-0 bg-white/15 text-white">
              {profile.accountStatus}
            </Badge>
          </div>
        </div>

        <CardContent className="relative -mt-12 grid gap-5 px-6 pb-6">
          <div className="flex flex-col items-center text-center">
            <div className="relative">
              <Avatar className="size-28 ring-4 ring-white shadow-xl">
                {displayAvatar ? <AvatarImage src={displayAvatar} alt={displayName} /> : null}
                <AvatarFallback className="bg-slate-900 text-2xl font-semibold text-white">
                  {initials}
                </AvatarFallback>
              </Avatar>
              {editing ? (
                <button
                  type="button"
                  disabled={uploadingAvatar || !r2Configured}
                  onClick={() => fileRef.current?.click()}
                  className="absolute -bottom-1 -right-1 grid size-9 place-items-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-md transition hover:bg-slate-50 disabled:opacity-50"
                  aria-label="Upload avatar"
                >
                  <Camera className="size-4" />
                </button>
              ) : null}
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="hidden"
                onChange={(e) => void onAvatarSelected(e.target.files?.[0] || null)}
              />
            </div>

            <h2 className="font-display mt-4 text-[2rem] leading-none tracking-tight text-slate-900">
              {displayName}
            </h2>
            <p className="mt-2 flex items-center justify-center gap-1.5 text-[13.5px] text-muted-foreground">
              <Mail className="size-3.5" />
              {profile.email}
            </p>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
              <Badge variant="secondary" className="gap-1 normal-case">
                <Shield className="size-3" />
                {profile.role}
              </Badge>
              <Badge variant="secondary" className="normal-case">
                @{editing ? draft.username : profile.username}
              </Badge>
            </div>
            {uploadingAvatar ? (
              <p className="mt-3 text-[12.5px] text-slate-500">Uploading avatar to R2…</p>
            ) : null}
            {editing && !r2Configured ? (
              <p className="mt-3 max-w-xs text-[12.5px] text-slate-500">
                Avatar upload needs R2 credentials and R2_PUBLIC_BASE_URL.
              </p>
            ) : null}
          </div>

          <div className="grid gap-2.5">
            <InfoRow icon={AtSign} label="Username" value={`@${profile.username}`} />
            <InfoRow icon={Shield} label="Role" value={profile.role} />
            <InfoRow icon={CheckCircle2} label="Email verified" value={formatDate(profile.emailVerifiedAt)} />
            <InfoRow icon={UserRound} label="Last login" value={formatDate(profile.lastLoginAt)} />
            <InfoRow icon={Globe2} label="Joined" value={formatDate(profile.createdAt)} />
          </div>
        </CardContent>
      </Card>

      {/* RIGHT — edit profile */}
      <Card className="border-border/80 shadow-sm">
        <CardHeader className="flex-row items-start justify-between gap-3 space-y-0 pb-3">
          <div>
            <CardTitle className="flex items-center gap-2 text-[15px]">
              <span className="grid size-8 place-items-center rounded-xl bg-slate-100 text-slate-700">
                <UserRound className="size-4" />
              </span>
              Edit profile
            </CardTitle>
            <p className="mt-1.5 text-[13px] text-muted-foreground">
              Fields stay locked until you click Edit profile.
            </p>
          </div>
          {!editing ? (
            <Button variant="outline" className="rounded-full" onClick={startEdit}>
              <Pencil className="size-3.5" />
              Edit profile
            </Button>
          ) : (
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                className="rounded-full"
                disabled={savingProfile || uploadingAvatar}
                onClick={cancelEdit}
              >
                <X className="size-3.5" />
                Cancel
              </Button>
              <Button
                variant="primary"
                className="rounded-full"
                disabled={savingProfile || uploadingAvatar}
                onClick={() => void saveProfile()}
              >
                <Save className="size-3.5" />
                {savingProfile ? "Saving…" : "Save changes"}
              </Button>
            </div>
          )}
        </CardHeader>
        <CardContent className="grid gap-4">
          <div
            className={cn(
              "rounded-xl border px-3.5 py-3 text-[12.5px]",
              editing
                ? "border-slate-200 bg-slate-50 text-slate-600"
                : "border-slate-200 bg-white text-slate-500",
            )}
          >
            <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
              {editing ? <Pencil className="size-3.5" /> : <Lock className="size-3.5" />}
              {editing ? "Editing enabled" : "View only"}
            </span>
            <span className="ml-2">
              {editing
                ? "Update your name, username, or avatar, then save."
                : "Click Edit profile to unlock the form."}
            </span>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="profile-name" className="text-[12.5px] text-slate-500">
              Full name
            </Label>
            <Input
              id="profile-name"
              disabled={!editing}
              className={fieldClass}
              value={draft.name}
              onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
              placeholder="Your name"
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="profile-username" className="text-[12.5px] text-slate-500">
              Username
            </Label>
            <Input
              id="profile-username"
              disabled={!editing}
              className={fieldClass}
              value={draft.username}
              onChange={(e) => setDraft((d) => ({ ...d, username: e.target.value }))}
              placeholder="username"
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="profile-email" className="text-[12.5px] text-slate-500">
              Email
            </Label>
            <Input
              id="profile-email"
              disabled
              className={fieldClass}
              value={profile.email}
            />
            <p className="text-[12px] text-slate-500">Email is managed by your sign-in account.</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
