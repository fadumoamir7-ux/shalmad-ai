import "server-only";

import { z } from "zod";

function blankToUndefined(value: unknown) {
  if (value === undefined || value === null) return undefined;
  if (typeof value === "string" && value.trim() === "") return undefined;
  return value;
}

const optionalNonEmpty = z.preprocess(
  blankToUndefined,
  z.string().min(1).optional(),
);

const optionalUrl = z.preprocess(
  blankToUndefined,
  z.string().url().optional(),
);

const adminEmails = z.preprocess(blankToUndefined, z.string().optional()).transform(
  (value) =>
    (value ?? "")
      .split(",")
      .map((part) => part.trim().toLowerCase())
      .filter(Boolean),
);

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  APP_URL: z.string().url().default("http://localhost:3000"),
  AUTH_SECRET: z.preprocess(blankToUndefined, z.string().min(32).optional()),
  /** Server-enforced session lifetime in days (default 7). */
  SESSION_TTL_DAYS: z.coerce.number().int().positive().max(30).default(7),
  /** Comma-separated real emails that receive admin role on register/login. Not seed users. */
  ADMIN_EMAILS: adminEmails,
  MONGODB_URI: optionalNonEmpty,
  OPENROUTER_API_KEY: optionalNonEmpty,
  OPENROUTER_BASE_URL: z.string().url().default("https://openrouter.ai/api/v1"),
  OPENROUTER_HTTP_REFERER: optionalUrl,
  OPENROUTER_APP_TITLE: z.string().default("SHALMAD AI"),
  R2_ACCOUNT_ID: optionalNonEmpty,
  R2_ACCESS_KEY_ID: optionalNonEmpty,
  R2_SECRET_ACCESS_KEY: optionalNonEmpty,
  R2_BUCKET: optionalNonEmpty,
  R2_ENDPOINT: optionalUrl,
  R2_PUBLIC_BASE_URL: optionalUrl,
  SMTP_HOST: optionalNonEmpty,
  SMTP_PORT: z.preprocess(blankToUndefined, z.coerce.number().int().positive().optional()),
  SMTP_USER: optionalNonEmpty,
  SMTP_PASS: optionalNonEmpty,
  EMAIL_FROM: optionalNonEmpty,
});

export type ServerEnv = z.infer<typeof envSchema>;

let cached: ServerEnv | null = null;

export function getEnv(): ServerEnv {
  if (cached) return cached;
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    throw new Error("Invalid environment configuration.");
  }
  cached = parsed.data;
  return cached;
}

export function envPresence() {
  const env = getEnv();
  return {
    mongodb: Boolean(env.MONGODB_URI),
    authSecret: Boolean(env.AUTH_SECRET),
    openrouter: Boolean(env.OPENROUTER_API_KEY),
    r2: Boolean(
      env.R2_ACCOUNT_ID &&
        env.R2_ACCESS_KEY_ID &&
        env.R2_SECRET_ACCESS_KEY &&
        env.R2_BUCKET &&
        env.R2_ENDPOINT,
    ),
    email: Boolean(env.SMTP_HOST && env.EMAIL_FROM),
  };
}

export function requireEnv<K extends keyof ServerEnv>(key: K): NonNullable<ServerEnv[K]> {
  const env = getEnv();
  const value = env[key];
  if (value === undefined || value === null || value === "") {
    throw new Error(`Missing required configuration: ${String(key)}`);
  }
  return value as NonNullable<ServerEnv[K]>;
}
