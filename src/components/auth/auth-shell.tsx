import Link from "next/link";
import type { ReactNode } from "react";

import { BrandMark } from "@/components/site/brand-mark";

export function AuthShell({
  title,
  mode,
  children,
  media,
  foot,
  topEnd,
  progress,
}: {
  title: string;
  mode: "signin" | "signup";
  children: ReactNode;
  media: { heading: string; meta: string };
  foot: ReactNode;
  topEnd?: ReactNode;
  progress?: { steps: string[]; active: number };
}) {
  const compact = Boolean(progress && progress.active > 0);

  return (
    <div
      className={`auth-shell${compact ? " su-compact" : ""}`}
      data-mode={mode}
    >
      <aside className="auth-media has-reel" aria-label="UGC made with SHALMAD AI">
        <div className="auth-frame has-reel is-ready">
          <div className="auth-ambient is-ready" aria-hidden="true" />
          <div className="reel">
            <div className="reel-info">
              <div className="auth-media-top">
                <BrandMark
                  href="/"
                  wordClassName="brand-auth-word"
                />
              </div>
            </div>
            <div className="reel-stage">
              <div className="reel-card" aria-hidden="true">
                <div className="auth-slide is-on">
                  <div
                    style={{
                      position: "absolute",
                      inset: 0,
                      background:
                        "radial-gradient(circle at 40% 30%, rgba(239,90,42,0.45), transparent 55%), linear-gradient(165deg,#2a221c,#121214)",
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
          <div className="auth-caption" style={{ position: "absolute", left: 30, right: 30, bottom: 28, zIndex: 3 }}>
            <div className="auth-caption-inner">
              <h2 style={{ fontSize: 22 }}>{media.heading}</h2>
              <p className="reel-meta">{media.meta}</p>
            </div>
          </div>
        </div>
      </aside>

      <main className="auth-main">
        <div className="auth-top">
          <Link href="/" className="back">
            ← SHALMAD AI
          </Link>
          {topEnd ? <div className="auth-top-end">{topEnd}</div> : null}
        </div>

        <div className={`auth-form-wrap ${progress ? "su" : "auth-simple"}`}>
          {progress ? (
            <ol className="su-steps" aria-label="Signup progress">
              {progress.steps.map((label, index) => {
                const state =
                  index < progress.active ? "is-done" : index === progress.active ? "is-on" : "";
                return (
                  <li key={label} className={state || undefined}>
                    <i aria-hidden="true" />
                    <span>{label}</span>
                  </li>
                );
              })}
            </ol>
          ) : null}

          <div className={`auth-head${progress ? " su-head" : ""}`}>
            <span data-logo="">
              <BrandMark href="/" wordClassName="brand-auth-word" />
            </span>
            <h1 className="auth-title">{title}</h1>
          </div>
          {children}
        </div>

        <p className="auth-foot">{foot}</p>
      </main>
    </div>
  );
}
