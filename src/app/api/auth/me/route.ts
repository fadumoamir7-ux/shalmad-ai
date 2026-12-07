export const instant = false;

import { NextResponse } from "next/server";

import { getCurrentUser } from "@/server/auth/session";
import { toErrorResponse } from "@/server/errors/to-response";
import { createRequestId } from "@/server/logging";

export async function GET() {
  const requestId = createRequestId();
  try {
    const user = await getCurrentUser();
    return NextResponse.json(
      { ok: true, user, requestId },
      { headers: { "x-request-id": requestId } },
    );
  } catch (error) {
    return toErrorResponse(error, requestId);
  }
}
