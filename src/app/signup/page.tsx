"use client";

import Link from "next/link";
import { Suspense, useState } from "react";

import { AuthForm } from "@/components/auth/auth-form";
import { AuthShell } from "@/components/auth/auth-shell";

const STEPS = ["Account", "Payment", "Ready"];

export default function SignUpPage() {
  const [active, setActive] = useState(0);

  const titles = ["Create your account", "Credits", "You’re ready"] as const;

  return (
    <AuthShell
      mode="signup"
      title={titles[active] ?? "Create your account"}
      progress={{ steps: STEPS, active }}
      media={{
        heading: "Coffee-shop creator cut",
        meta: "UGC · 9:16 · 20 sec",
      }}
      topEnd={
        <>
          <span className="muted">Have an account?</span>{" "}
          <Link className="link" href="/signin">
            Sign in
          </Link>
        </>
      }
      foot={
        <>
          By continuing you agree to the <Link href="/terms">Terms</Link> and{" "}
          <Link href="/help">Acceptable Use</Link> · <Link href="/privacy">Privacy</Link>
        </>
      }
    >
      <Suspense fallback={<p className="auth-sub">Loading…</p>}>
        <AuthForm
          mode="signup"
          onSignupPhase={(phase) => {
            setActive(phase === "account" ? 0 : phase === "payment" ? 1 : 2);
          }}
        />
      </Suspense>
    </AuthShell>
  );
}
