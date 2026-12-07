import Link from "next/link";
import { Suspense } from "react";

import { AuthForm } from "@/components/auth/auth-form";
import { AuthShell } from "@/components/auth/auth-shell";

export const instant = false;

export const metadata = {
  title: "Sign In",
};

export default function SignInPage() {
  return (
    <AuthShell
      mode="signin"
      title="Welcome back"
      media={{
        heading: "Product UGC in natural light",
        meta: "creator style · 9:16 · handheld",
      }}
      foot={
        <>
          <Link href="/terms">Terms</Link> · <Link href="/privacy">Privacy</Link> ·{" "}
          <Link href="/help">Help</Link>
        </>
      }
    >
      <Suspense fallback={<p className="auth-sub">Loading…</p>}>
        <AuthForm mode="signin" />
      </Suspense>
    </AuthShell>
  );
}
