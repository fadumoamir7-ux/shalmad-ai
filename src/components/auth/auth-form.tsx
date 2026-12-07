"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

type Mode = "signin" | "signup";

type AuthResponse = {
  ok?: boolean;
  redirectTo?: string;
  user?: { role?: string; name?: string; username?: string; email?: string };
  error?: { message?: string; code?: string };
};

type FieldErrors = {
  username?: string;
  email?: string;
  password?: string;
};

type SignupPhase = "account" | "payment" | "ready";

function resolveRedirect(data: AuthResponse, next: string) {
  const role = data.user?.role;
  if (
    next.startsWith("/") &&
    !["/app", "/studio", "/admin", "/dashboard", "/admin/dashboard"].includes(next)
  ) {
    if (next.startsWith("/admin") && role !== "admin") {
      return data.redirectTo || "/dashboard";
    }
    return next;
  }
  if (data.redirectTo?.startsWith("/")) return data.redirectTo;
  return role === "admin" ? "/admin" : "/dashboard";
}

function emailOk(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());
}

function usernameOk(value: string) {
  return /^[a-zA-Z0-9_]{3,32}$/.test(value.trim());
}

function GoogleGlyph() {
  return (
    <svg className="i" width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844a4.14 4.14 0 0 1-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615Z"
      />
      <path
        fill="#34A853"
        d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18Z"
      />
      <path
        fill="#FBBC05"
        d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.997 8.997 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332Z"
      />
      <path
        fill="#EA4335"
        d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58Z"
      />
    </svg>
  );
}

export function AuthForm({
  mode,
  onSignupPhase,
}: {
  mode: Mode;
  onSignupPhase?: (phase: SignupPhase) => void;
}) {
  const router = useRouter();
  const search = useSearchParams();
  const next = search.get("next") || "/dashboard";

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [loading, setLoading] = useState(false);
  const [signupPhase, setSignupPhase] = useState<SignupPhase>("account");
  const [created, setCreated] = useState<{
    username?: string;
    email?: string;
    redirectTo: string;
  } | null>(null);

  function setPhase(phase: SignupPhase) {
    setSignupPhase(phase);
    onSignupPhase?.(phase);
  }

  function clearField(key: keyof FieldErrors) {
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  }

  function validate(): boolean {
    const nextErrors: FieldErrors = {};
    if (mode === "signup" && !usernameOk(username)) {
      nextErrors.username = "Use 3–32 letters, numbers, or underscores.";
    }
    if (!emailOk(email)) {
      nextErrors.email = "Enter a valid email address.";
    }
    if (mode === "signup") {
      if (password.length < 8) nextErrors.password = "Use at least 8 characters.";
      else if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
        nextErrors.password = "Include a letter and a number.";
      }
    } else if (!password) {
      nextErrors.password = "Enter your password.";
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      toast.error("Please fix the highlighted fields.");
      return false;
    }
    return true;
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!validate()) return;
    setLoading(true);
    setErrors({});

    const endpoint = mode === "signup" ? "/api/auth/register" : "/api/auth/login";
    const payload =
      mode === "signup"
        ? { username: username.trim(), email: email.trim(), password }
        : { email: email.trim(), password };

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await response.json()) as AuthResponse;

      if (!response.ok || !data.ok) {
        const message = data.error?.message || "Something went wrong. Please try again.";
        const code = data.error?.code;
        if (code === "email_taken") {
          setErrors({ email: message });
        } else if (code === "username_taken") {
          setErrors({ username: message });
        } else if (code === "invalid_credentials") {
          toast.error("Invalid email or password");
          return;
        } else if (code === "admin_required" || response.status === 403) {
          toast.error("Access denied");
          return;
        } else if (code === "unauthenticated" || response.status === 401) {
          toast.error("Session expired");
          return;
        }
        toast.error(message);
        return;
      }

      if (mode === "signup") {
        const redirectTo = resolveRedirect(data, next);
        setCreated({
          username: data.user?.username || username.trim(),
          email: data.user?.email || email.trim(),
          redirectTo,
        });
        toast.success("Account created successfully");
        setPhase("payment");
        return;
      }

      toast.success("Login successful");
      router.replace(resolveRedirect(data, next));
      router.refresh();
    } catch {
      toast.error("Can’t reach the SHALMAD server. Check your connection.");
    } finally {
      setLoading(false);
    }
  }

  if (mode === "signup" && signupPhase === "payment" && created) {
    return (
      <div className="su-step" style={{ display: "grid", gap: 22 }}>
        <p className="su-choice">
          Signed in as <b>{created.email}</b>. This build has no payment gateway — credits stay at 0
          until an admin grants them.
        </p>
        <div className="su-trial-note">
          <span>
            <b>Continue without checkout.</b> Open your dashboard to use the studio.
          </span>
        </div>
        <button type="button" className="btn btn-primary btn-lg btn-block" onClick={() => setPhase("ready")}>
          Continue
        </button>
        <button type="button" className="su-back" onClick={() => setPhase("account")}>
          ← Back to account
        </button>
      </div>
    );
  }

  if (mode === "signup" && signupPhase === "ready" && created) {
    return (
      <div className="su-state" style={{ display: "grid", gap: 20 }}>
        <div className="su-state-ic is-ok" aria-hidden="true">
          ✓
        </div>
        <p className="auth-sub" style={{ margin: 0 }}>
          Hi {created.username || "there"} — account created with the default USER role.
        </p>
        <button
          type="button"
          className="btn btn-primary btn-lg btn-block"
          onClick={() => {
            router.replace(created.redirectTo);
            router.refresh();
          }}
        >
          Open dashboard
        </button>
      </div>
    );
  }

  return (
    <div className="auth-form-stack" style={{ display: "grid", gap: 20 }}>
      <div className="auth-oauth">
        <button
          type="button"
          className="btn btn-secondary btn-lg"
          disabled
          title="Google OAuth is not configured"
        >
          <GoogleGlyph />
          Continue with Google
        </button>
      </div>
      <div className="auth-or">or</div>

      <form className="auth-form" id="authForm" onSubmit={onSubmit} noValidate>
        {mode === "signup" ? (
          <div className="field">
            <label htmlFor="username">Username</label>
            <input
              className={`input${errors.username ? " is-invalid" : ""}`}
              id="username"
              name="username"
              autoComplete="username"
              placeholder="your_username"
              required
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                clearField("username");
              }}
              aria-invalid={Boolean(errors.username)}
            />
            {errors.username ? <span className="field-error">{errors.username}</span> : null}
          </div>
        ) : null}

        <div className="field">
          <label htmlFor="email">Email</label>
          <input
            className={`input${errors.email ? " is-invalid" : ""}`}
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            required
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              clearField("email");
            }}
            aria-invalid={Boolean(errors.email)}
          />
          {errors.email ? <span className="field-error">{errors.email}</span> : null}
        </div>

        <div className="field">
          <div className="field-row">
            <label htmlFor="password">Password</label>
            {mode === "signin" ? (
              <button type="button" className="link-quiet" disabled title="Coming next">
                Forgot?
              </button>
            ) : null}
          </div>
          <div className="input-wrap">
            <input
              className={`input${errors.password ? " is-invalid" : ""}`}
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
              placeholder={mode === "signup" ? "At least 8 characters" : "Your password"}
              required
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                clearField("password");
              }}
              aria-invalid={Boolean(errors.password)}
            />
            <button
              type="button"
              className="pw-toggle"
              aria-label={showPassword ? "Hide password" : "Show password"}
              onClick={() => setShowPassword((v) => !v)}
            >
              {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
          {errors.password ? <span className="field-error">{errors.password}</span> : null}
        </div>

        <button
          className={`btn btn-primary btn-lg btn-block${loading ? " is-loading" : ""}`}
          type="submit"
          disabled={loading}
        >
          {mode === "signup" ? "Create account" : "Sign in"}
        </button>
      </form>

      {mode === "signin" ? (
        <div className="auth-links">
          <span className="muted" style={{ color: "var(--muted)" }}>
            New here?
          </span>
          <Link className="link" href="/signup">
            Create account
          </Link>
        </div>
      ) : null}
    </div>
  );
}
