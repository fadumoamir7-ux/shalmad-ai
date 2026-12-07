export const instant = false;

import { NextResponse } from "next/server";

import { envPresence, getEnv } from "@/server/env";
import { isMongoConfigured } from "@/server/db/mongoose";
import { isOpenRouterConfigured } from "@/server/ai/openrouter/client";
import { isR2Configured } from "@/server/storage/r2";
import { createRequestId } from "@/server/logging";
import { toErrorResponse } from "@/server/errors/to-response";

export async function GET() {
  const requestId = createRequestId();
  try {
    const env = getEnv();
    const presence = envPresence();

    return NextResponse.json(
      {
        ok: true,
        service: "shalmad-ai",
        requestId,
        environment: env.NODE_ENV,
        configured: {
          ...presence,
          mongodb: isMongoConfigured(),
          openrouter: isOpenRouterConfigured(),
          r2: isR2Configured(),
        },
        notes: [
          "Missing integrations report as unconfigured — they are not simulated.",
          "No secrets are included in this response.",
        ],
      },
      { headers: { "x-request-id": requestId } },
    );
  } catch (error) {
    return toErrorResponse(error, requestId);
  }
}
