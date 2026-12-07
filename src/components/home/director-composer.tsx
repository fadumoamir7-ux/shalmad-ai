"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUp, Mic, Plus, Upload, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { saveCreateDraft } from "@/lib/create-draft";

const IDEAS = [
  "Make a Reel ad for my shoes",
  "Muuqaal u samee dukaankayga",
  "UGC unboxing for my skincare",
  "Handheld selfie ad for my cream",
];

const ACCEPT = "image/png,image/jpeg,image/webp";

type ProductAtt = { name: string; previewUrl: string };

function readFileAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not read the file."));
    reader.readAsDataURL(file);
  });
}

export function DirectorComposer({ signedIn = false }: { signedIn?: boolean }) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const pickRef = useRef<HTMLDivElement>(null);
  const addRef = useRef<HTMLButtonElement>(null);

  const [idea, setIdea] = useState("");
  const [seedance, setSeedance] = useState(false);
  const [banner, setBanner] = useState(!signedIn);
  const [ideaIndex, setIdeaIndex] = useState(0);
  const [pickOpen, setPickOpen] = useState(false);
  const [product, setProduct] = useState<ProductAtt | null>(null);
  const [dragOver, setDragOver] = useState(false);

  const canStart = idea.trim().length > 0 || Boolean(product);
  const placeholder = IDEAS[ideaIndex % IDEAS.length];

  const guestHref = useMemo(() => {
    const q = new URLSearchParams();
    q.set("next", "/studio/video");
    if (idea.trim()) q.set("idea", idea.trim());
    if (seedance) q.set("seedance", "1");
    return `/signup?${q.toString()}`;
  }, [idea, seedance]);

  useEffect(() => {
    if (!pickOpen) return;
    function onDoc(event: MouseEvent) {
      const target = event.target as Node;
      if (pickRef.current?.contains(target) || addRef.current?.contains(target)) return;
      setPickOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setPickOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [pickOpen]);

  async function onPickFile(file: File | null) {
    if (!file) return;
    if (!ACCEPT.split(",").includes(file.type)) return;
    const previewUrl = await readFileAsDataUrl(file);
    setProduct({
      name: file.name.replace(/\.[^.]+$/, "") || "Product",
      previewUrl,
    });
    setPickOpen(false);
  }

  function start() {
    saveCreateDraft({
      mode: "ugc",
      idea: idea.trim() || undefined,
      seedance,
      product,
    });
    if (signedIn) {
      router.push("/studio/video");
      return;
    }
    window.location.href = guestHref;
  }

  return (
    <div
      id="composer"
      className={`hc-wrap hc-in${banner ? " has-banner" : ""}`}
    >
      {banner ? (
        <div className="hc-banner" id="hcBanner">
          <span className="hc-banner-t">Sign in to save your ads</span>
          <Link className="hc-banner-go" href="/signup">
            Continue with Google
          </Link>
          <button
            type="button"
            className="hc-banner-x"
            aria-label="Hide this"
            onClick={() => setBanner(false)}
          >
            <X className="size-3.5" />
          </button>
        </div>
      ) : null}

      <div className="hc-peek" aria-hidden>
        <svg viewBox="0 0 24 24">
          <rect width="24" height="24" rx="7" fill="#f3f3f4" />
          <text
            x="12"
            y="16.5"
            textAnchor="middle"
            fontSize="12"
            fontWeight="700"
            fill="#0e0e10"
            fontFamily="Geist, Inter, ui-sans-serif, system-ui, sans-serif"
          >
            S
          </text>
          <circle cx="17.2" cy="6.8" r="1.7" fill="#EF5A2A" />
        </svg>
      </div>

      <form
        className="hc-box"
        onSubmit={(e) => {
          e.preventDefault();
          if (canStart) start();
        }}
      >
        <div className="hc-atts">
          {product ? (
            <div className="hc-att">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={product.previewUrl} alt="" />
              <span>
                <b>{product.name}</b>
                <span className="hc-att-sub">Product photo</span>
              </span>
              <button
                type="button"
                className="hc-att-x"
                aria-label="Remove product photo"
                onClick={() => setProduct(null)}
              >
                <X className="size-3.5" />
              </button>
            </div>
          ) : null}
        </div>

        <div className="hc-field">
          <label htmlFor="cmdInput" className="sr-only">
            What ad are we making?
          </label>
          <textarea
            id="cmdInput"
            rows={1}
            maxLength={4000}
            value={idea}
            onChange={(e) => setIdea(e.target.value)}
            placeholder=""
          />
          {!idea ? (
            <span className="hc-ph" aria-hidden>
              <span className="hc-ph-t">{placeholder}</span>
              <i className="hc-ph-dot" />
              <button
                type="button"
                className="hc-use"
                onClick={() => {
                  setIdea(placeholder);
                  setIdeaIndex((i) => i + 1);
                }}
              >
                Use
              </button>
            </span>
          ) : null}
        </div>

        <div className="hc-bar">
          <button
            ref={addRef}
            type="button"
            className="hc-icon"
            id="cmdAdd"
            aria-label="Add a product photo"
            aria-haspopup="menu"
            aria-expanded={pickOpen}
            onClick={() => setPickOpen((v) => !v)}
          >
            <Plus className="size-4" strokeWidth={2.2} />
          </button>

          <button
            type="button"
            className="sd-tog"
            role="switch"
            aria-checked={seedance}
            aria-label="Make the video with Seedance 2 (ByteDance)"
            title="Seedance 2"
            onClick={() => setSeedance((v) => !v)}
          >
            <i />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            className="sd-mark"
            src="https://cdn.jsdelivr.net/npm/@lobehub/icons-static-svg@1.95.1/icons/bytedance.svg"
            alt=""
            width={22}
            height={22}
            draggable={false}
          />

          <span className="hc-sp" />

          <span className="hc-who" title="Director">
            <span className="hc-who-mk">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="https://cdn.jsdelivr.net/npm/@lobehub/icons-static-svg@1.95.1/icons/claude.svg"
                alt=""
                width={16}
                height={16}
                draggable={false}
                style={{ filter: "invert(1)" }}
              />
            </span>
            <span className="hc-who-n">Director</span>
          </span>

          <button
            type="button"
            className="hc-icon hc-mic"
            aria-label="Speak your idea"
            title="Speak: Somali or English"
          >
            <Mic className="size-4" />
          </button>

          {canStart ? (
            <button type="submit" className="hc-send is-on" aria-label="Start">
              <ArrowUp className="size-4" strokeWidth={2.4} />
            </button>
          ) : (
            <button type="submit" className="hc-send" aria-label="Start" disabled>
              <ArrowUp className="size-4" strokeWidth={2.4} />
            </button>
          )}
        </div>
      </form>

      {pickOpen ? (
        <div
          ref={pickRef}
          className="pick is-open"
          role="menu"
          aria-label="Add a product photo"
        >
          <label
            className={`pick-upload${dragOver ? " is-drag" : ""}`}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              void onPickFile(e.dataTransfer.files?.[0] || null);
            }}
          >
            <Upload className="size-4 shrink-0" />
            <span>
              Upload a product photo
              <br />
              <span className="xs muted" style={{ fontWeight: 400 }}>
                PNG, JPG or WebP, clear label
              </span>
            </span>
            <input
              ref={fileRef}
              type="file"
              accept={ACCEPT}
              aria-label="Upload a product photo PNG, JPG or WebP, clear label"
              onChange={(e) => {
                void onPickFile(e.target.files?.[0] || null);
                e.target.value = "";
              }}
            />
          </label>
        </div>
      ) : null}
    </div>
  );
}
