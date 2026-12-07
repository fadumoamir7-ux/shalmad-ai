import { NextResponse } from "next/server";
import { ZodError } from "zod";

import { AppError, isAppError } from "@/server/errors/app-error";
import { createRequestId, logError } from "@/server/logging";

export function toErrorResponse(error: unknown, requestId = createRequestId()) {
  if (error instanceof ZodError) {
    const appError = new AppError({
      category: "validation",
      code: "validation_failed",
      details: { issues: error.issues.map((issue) => ({ path: issue.path, message: issue.message })) },
    });
    logError({ requestId, category: appError.category, code: appError.code, error });
    return NextResponse.json(
      {
        ok: false as const,
        error: {
          message: appError.publicMessage,
          code: appError.code,
          requestId,
        },
      },
      { status: appError.status, headers: { "x-request-id": requestId } },
    );
  }

  if (isAppError(error)) {
    logError({ requestId, category: error.category, code: error.code, error });
    return NextResponse.json(
      {
        ok: false as const,
        error: {
          message: error.publicMessage,
          code: error.code,
          requestId,
        },
      },
      { status: error.status, headers: { "x-request-id": requestId } },
    );
  }

  logError({ requestId, category: "internal", error });
  const fallback = new AppError({ category: "internal" });
  return NextResponse.json(
    {
      ok: false as const,
      error: {
        message: fallback.publicMessage,
        code: "internal_error",
        requestId,
      },
    },
    { status: 500, headers: { "x-request-id": requestId } },
  );
}
