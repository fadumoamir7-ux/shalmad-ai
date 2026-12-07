import "server-only";

import { NextRequest } from "next/server";

import { getEnv } from "@/server/env";
import { AppError } from "@/server/errors/app-error";

/** Reject cross-site state-changing requests (CSRF mitigation with SameSite cookies). */
export function assertSameOrigin(request: NextRequest) {
  const appUrl = getEnv().APP_URL;
  let expectedOrigin: string;
  try {
    expectedOrigin = new URL(appUrl).origin;
  } catch {
    return;
  }

  const origin = request.headers.get("origin");
  if (origin) {
    if (origin !== expectedOrigin) {
      throw new AppError({
        category: "forbidden",
        code: "csrf_origin_mismatch",
        publicMessage: "Request origin is not allowed.",
      });
    }
    return;
  }

  const referer = request.headers.get("referer");
  if (referer) {
    try {
      if (new URL(referer).origin !== expectedOrigin) {
        throw new AppError({
          category: "forbidden",
          code: "csrf_referer_mismatch",
          publicMessage: "Request origin is not allowed.",
        });
      }
      return;
    } catch (error) {
      if (error instanceof AppError) throw error;
    }
  }

  // Non-browser clients (tests/curl) without Origin/Referer are allowed in development.
  if (getEnv().NODE_ENV === "production") {
    throw new AppError({
      category: "forbidden",
      code: "csrf_missing_origin",
      publicMessage: "Request origin is not allowed.",
    });
  }
}
