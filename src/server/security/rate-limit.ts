import "server-only";

import { AppError } from "@/server/errors/app-error";

type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();

export function rateLimit(input: {
  key: string;
  limit: number;
  windowMs: number;
}) {
  const now = Date.now();
  const existing = buckets.get(input.key);

  if (!existing || existing.resetAt <= now) {
    buckets.set(input.key, { count: 1, resetAt: now + input.windowMs });
    return;
  }

  if (existing.count >= input.limit) {
    throw new AppError({
      category: "rate_limit",
      code: "rate_limited",
    });
  }

  existing.count += 1;
  buckets.set(input.key, existing);
}
