export const instant = false;

import { NextResponse } from "next/server";

import { requireUser } from "@/server/auth/session";
import { getWalletBalance } from "@/server/credits/wallet";
import { toErrorResponse } from "@/server/errors/to-response";
import { createRequestId } from "@/server/logging";

export async function GET() {
  const requestId = createRequestId();
  try {
    const user = await requireUser();
    const wallet = await getWalletBalance(user.id);
    return NextResponse.json(
      { ok: true, requestId, wallet },
      { headers: { "x-request-id": requestId } },
    );
  } catch (error) {
    return toErrorResponse(error, requestId);
  }
}
