export const instant = false;

import { NextRequest, NextResponse } from "next/server";

import { destroySession, getCurrentUser } from "@/server/auth/session";
import { toErrorResponse } from "@/server/errors/to-response";
import { createRequestId } from "@/server/logging";
import { assertSameOrigin } from "@/server/security/origin";
import { logAuthEvent } from "@/server/security/auth-events";

export async function POST(request: NextRequest) {
  const requestId = createRequestId();
  try {
    assertSameOrigin(request);
    const user = await getCurrentUser();
    await destroySession();
    logAuthEvent("auth.logout", {
      requestId,
      userId: user?.id,
      email: user?.email,
      role: user?.role,
    });
    return NextResponse.json(
      { ok: true, requestId },
      { headers: { "x-request-id": requestId } },
    );
  } catch (error) {
    return toErrorResponse(error, requestId);
  }
}
