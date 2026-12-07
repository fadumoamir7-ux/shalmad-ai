import "server-only";

import { nanoid } from "nanoid";

type LogLevel = "info" | "warn" | "error";

const SENSITIVE_KEYS = [
  "password",
  "passwordHash",
  "token",
  "authorization",
  "cookie",
  "secret",
  "apiKey",
  "OPENROUTER_API_KEY",
  "R2_SECRET_ACCESS_KEY",
  "AUTH_SECRET",
];

function redact(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(redact);
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, nested] of Object.entries(value as Record<string, unknown>)) {
      if (SENSITIVE_KEYS.some((s) => key.toLowerCase().includes(s.toLowerCase()))) {
        out[key] = "[redacted]";
      } else {
        out[key] = redact(nested);
      }
    }
    return out;
  }
  return value;
}

function write(level: LogLevel, payload: Record<string, unknown>) {
  const safePayload = redact(payload) as Record<string, unknown>;
  const line = JSON.stringify({
    ts: new Date().toISOString(),
    level,
    ...safePayload,
  });
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.info(line);
}

export function createRequestId() {
  return nanoid(16);
}

export function logInfo(payload: Record<string, unknown>) {
  write("info", payload);
}

export function logWarn(payload: Record<string, unknown>) {
  write("warn", payload);
}

export function logError(payload: Record<string, unknown>) {
  const error = payload.error;
  const safeError =
    error instanceof Error
      ? { name: error.name, message: error.message }
      : typeof error === "string"
        ? { message: error }
        : undefined;

  write("error", {
    ...payload,
    error: safeError,
  });
}
