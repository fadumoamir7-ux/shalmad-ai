import "server-only";

import { getEnv } from "@/server/env";
import { AppError } from "@/server/errors/app-error";

export function isOpenRouterConfigured() {
  return Boolean(getEnv().OPENROUTER_API_KEY);
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function openRouterFetch(path: string, init?: RequestInit) {
  const env = getEnv();
  if (!env.OPENROUTER_API_KEY) {
    throw new AppError({
      category: "dependency",
      code: "openrouter_unconfigured",
      publicMessage: "The AI service is not configured yet.",
    });
  }

  const base = env.OPENROUTER_BASE_URL.replace(/\/$/, "");
  const response = await fetch(`${base}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${env.OPENROUTER_API_KEY}`,
      "Content-Type": "application/json",
      ...(env.OPENROUTER_HTTP_REFERER
        ? { "HTTP-Referer": env.OPENROUTER_HTTP_REFERER }
        : { "HTTP-Referer": env.APP_URL }),
      "X-Title": env.OPENROUTER_APP_TITLE,
      ...(init?.headers ?? {}),
    },
  });

  if (!response.ok) {
    let detail = "";
    let reason = "";
    let limitSource = "";
    try {
      const payload = (await response.json()) as {
        error?: {
          message?: string;
          code?: number | string;
          metadata?: { reason?: string; remedy_hint?: string; limit_source?: string };
        };
        message?: string;
      };
      detail = payload.error?.message || payload.message || "";
      reason = payload.error?.metadata?.reason || "";
      limitSource = payload.error?.metadata?.limit_source || "";
    } catch {
      /* ignore parse errors */
    }

    const retryAfterRaw = response.headers.get("retry-after");
    const retryAfter = retryAfterRaw ? Number(retryAfterRaw) : undefined;
    const lower = `${detail} ${reason} ${limitSource}`.toLowerCase();

    let publicMessage =
      "The AI service is temporarily unavailable. Please try again later.";
    let code = "openrouter_error";

    if (
      response.status === 402 ||
      lower.includes("insufficient credits") ||
      lower.includes("in_flight_budget") ||
      lower.includes("weight_exceeds_budget") ||
      lower.includes("available credits")
    ) {
      code = "openrouter_credits";
      if (reason === "in_flight_budget_exhausted" || lower.includes("in_flight")) {
        publicMessage = retryAfter
          ? `AI provider is finishing a previous job. Retrying in about ${Math.ceil(retryAfter)}s…`
          : "AI provider is finishing a previous job. Retrying shortly…";
      } else if (reason === "weight_exceeds_budget") {
        publicMessage =
          "This video is too expensive for the current OpenRouter balance. Use a cheaper model (Seedance Mini) or add credits.";
      } else {
        publicMessage =
          "The AI provider is out of credits. Add funds in OpenRouter, then retry.";
      }
    } else if (detail) {
      publicMessage = detail
        .replace(/https?:\/\/openrouter\.ai\/settings\/credits/gi, "OpenRouter credits")
        .replace(/\s+/g, " ")
        .trim();
    }

    throw new AppError({
      category: "dependency",
      code,
      publicMessage,
      status: response.status === 402 ? 402 : 502,
      details: {
        reason: reason || undefined,
        limitSource: limitSource || undefined,
        retryAfter: Number.isFinite(retryAfter) ? retryAfter : undefined,
        providerMessage: detail || undefined,
      },
    });
  }

  return response;
}

/** Retry OpenRouter calls that fail only because in-flight budget is settling. */
export async function openRouterFetchWithInFlightRetry(
  path: string,
  init?: RequestInit,
  opts?: { maxAttempts?: number },
) {
  const maxAttempts = opts?.maxAttempts ?? 4;
  let lastError: unknown;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      return await openRouterFetch(path, init);
    } catch (error) {
      lastError = error;
      if (!(error instanceof AppError) || error.code !== "openrouter_credits") {
        throw error;
      }

      const reason = String(error.details?.reason || "");
      if (reason === "weight_exceeds_budget") {
        throw error;
      }
      if (
        reason !== "in_flight_budget_exhausted" &&
        !String(error.publicMessage || "").toLowerCase().includes("finishing a previous")
      ) {
        throw error;
      }

      if (attempt >= maxAttempts - 1) {
        throw new AppError({
          category: "dependency",
          code: "openrouter_credits",
          status: 402,
          publicMessage:
            "AI provider is still settling a previous video. Wait about 2 minutes, then try Seedance Mini at 4s.",
          details: error.details,
        });
      }

      const retryAfter = Number(error.details?.retryAfter);
      const waitSec = Number.isFinite(retryAfter) && retryAfter > 0
        ? Math.min(retryAfter, 90)
        : Math.min(15 * (attempt + 1), 60);
      await sleep(waitSec * 1000);
    }
  }

  throw lastError;
}
