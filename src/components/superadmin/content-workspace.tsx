"use client";

import { ImageIcon, Moon, Pencil, Save, Sun, Upload, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

type BrandLogos = {
  logoDarkUrl: string;
  logoLightUrl: string;
  faviconDarkUrl: string;
  faviconLightUrl: string;
};

type SlotKey = keyof BrandLogos;

async function uploadBrandAsset(file: File) {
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
    throw new Error(presign.error?.message || "Could not start upload.");
  }
  if (presign.unavailable) {
    throw new Error(presign.message || "R2 storage is not configured.");
  }
  const put = await fetch(presign.upload.url as string, {
    method: "PUT",
    headers: { "Content-Type": file.type },
    body: file,
  });
  if (!put.ok) throw new Error("Upload failed.");
  const publicUrl = presign.upload.publicUrl as string | null;
  if (!publicUrl) throw new Error("Missing R2_PUBLIC_BASE_URL.");
  return publicUrl;
}

function LogoSlot({
  label,
  hint,
  url,
  editing,
  uploading,
  darkSurface,
  onUpload,
}: {
  label: string;
  hint: string;
  url: string;
  editing: boolean;
  uploading: boolean;
  darkSurface?: boolean;
  onUpload: (file: File) => void;
}) {
  const ref = useRef<HTMLInputElement>(null);

  return (
    <div className="grid gap-2">
      <div className="text-[12.5px] font-medium text-slate-500">{label}</div>
      <button
        type="button"
        disabled={!editing || uploading}
        onClick={() => editing && ref.current?.click()}
        className={cn(
          "group relative flex min-h-[140px] items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-white transition",
          editing
            ? "cursor-pointer border-dashed hover:border-slate-300"
            : "cursor-default",
          uploading && "opacity-60",
        )}
      >
        {url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={url}
            alt={label}
            className={cn(
              "max-h-16 max-w-[70%] object-contain",
              darkSurface && "drop-shadow-sm",
            )}
          />
        ) : (
          <div className="grid place-items-center gap-2 text-slate-500">
            <Upload className="size-5" />
            <span className="text-[12.5px]">{editing ? hint : "No asset yet"}</span>
          </div>
        )}
        {editing ? (
          <span className="absolute bottom-2 right-2 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 shadow-sm">
            {uploading ? "Uploading…" : "Upload"}
          </span>
        ) : null}
      </button>
      <input
        ref={ref}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onUpload(file);
          e.currentTarget.value = "";
        }}
      />
    </div>
  );
}

export function ContentWorkspace() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [uploading, setUploading] = useState<SlotKey | null>(null);
  const [r2Configured, setR2Configured] = useState(false);
  const [brand, setBrand] = useState<BrandLogos>({
    logoDarkUrl: "",
    logoLightUrl: "",
    faviconDarkUrl: "",
    faviconLightUrl: "",
  });
  const [draft, setDraft] = useState<BrandLogos>({
    logoDarkUrl: "",
    logoLightUrl: "",
    faviconDarkUrl: "",
    faviconLightUrl: "",
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/content/brand");
      const data = await res.json();
      if (!res.ok || !data.ok) {
        toast.error(data.error?.message || "Could not load logos.");
        return;
      }
      const next = data.brand as BrandLogos;
      setBrand(next);
      setDraft(next);
      setR2Configured(Boolean(data.storage?.r2Configured));
    } catch {
      toast.error("Could not load logos.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function startEdit() {
    setDraft(brand);
    setEditing(true);
  }

  function cancelEdit() {
    setDraft(brand);
    setEditing(false);
  }

  async function handleUpload(slot: SlotKey, file: File) {
    if (!file.type.startsWith("image/")) {
      toast.error("Choose an image file.");
      return;
    }
    if (!r2Configured) {
      toast.error("Configure R2 storage first.");
      return;
    }
    setUploading(slot);
    try {
      const url = await uploadBrandAsset(file);
      setDraft((d) => ({ ...d, [slot]: url }));
      toast.success("Uploaded. Save to apply.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Upload failed.");
    } finally {
      setUploading(null);
    }
  }

  async function save() {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/content/brand", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        toast.error(data.error?.message || "Could not save logos.");
        return;
      }
      const next = data.brand as BrandLogos;
      setBrand(next);
      setDraft(next);
      setEditing(false);
      toast.success("Logos saved.");
    } catch {
      toast.error("Could not save logos.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <Skeleton className="h-[420px] w-full rounded-2xl" />;
  }

  const view = editing ? draft : brand;

  return (
    <Card className="border-border/80 shadow-sm">
      <CardHeader className="flex-row items-start justify-between gap-3 space-y-0 pb-3">
        <div>
          <CardTitle className="flex items-center gap-2 text-[15px]">
            <span className="grid size-8 place-items-center rounded-xl bg-slate-100 text-slate-700">
              <ImageIcon className="size-4" />
            </span>
            Logo
          </CardTitle>
          <p className="mt-1.5 text-[13px] text-muted-foreground">
            Dark and light logos plus favicons. Click edit to upload.
          </p>
        </div>
        {!editing ? (
          <Button variant="outline" className="rounded-full" onClick={startEdit}>
            <Pencil className="size-3.5" />
            Edit
          </Button>
        ) : (
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              className="rounded-full"
              disabled={saving || Boolean(uploading)}
              onClick={cancelEdit}
            >
              <X className="size-3.5" />
              Cancel
            </Button>
            <Button
              variant="primary"
              className="rounded-full"
              disabled={saving || Boolean(uploading)}
              onClick={() => void save()}
            >
              <Save className="size-3.5" />
              {saving ? "Saving…" : "Save changes"}
            </Button>
          </div>
        )}
      </CardHeader>
      <CardContent className="grid gap-5">
        {!r2Configured ? (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-[13px] text-amber-800">
            R2 is not configured. Add credentials and R2_PUBLIC_BASE_URL to enable uploads.
          </div>
        ) : null}

        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 p-4">
            <div className="mb-3 flex items-center gap-2 text-[13px] font-medium text-slate-700">
              <Moon className="size-4" />
              Dark mode
            </div>
            <div className="grid gap-4">
              <LogoSlot
                label="Logo · dark"
                hint="Upload dark logo"
                url={view.logoDarkUrl}
                editing={editing}
                uploading={uploading === "logoDarkUrl"}
                darkSurface
                onUpload={(file) => void handleUpload("logoDarkUrl", file)}
              />
              <LogoSlot
                label="Favicon · dark"
                hint="Upload dark favicon"
                url={view.faviconDarkUrl}
                editing={editing}
                uploading={uploading === "faviconDarkUrl"}
                darkSurface
                onUpload={(file) => void handleUpload("faviconDarkUrl", file)}
              />
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 p-4">
            <div className="mb-3 flex items-center gap-2 text-[13px] font-medium text-slate-700">
              <Sun className="size-4" />
              Light mode
            </div>
            <div className="grid gap-4">
              <LogoSlot
                label="Logo · light"
                hint="Upload light logo"
                url={view.logoLightUrl}
                editing={editing}
                uploading={uploading === "logoLightUrl"}
                onUpload={(file) => void handleUpload("logoLightUrl", file)}
              />
              <LogoSlot
                label="Favicon · light"
                hint="Upload light favicon"
                url={view.faviconLightUrl}
                editing={editing}
                uploading={uploading === "faviconLightUrl"}
                onUpload={(file) => void handleUpload("faviconLightUrl", file)}
              />
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
