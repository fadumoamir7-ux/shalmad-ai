export const instant = false;

import { createHash } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { connectMongo } from "@/server/db/mongoose";
import { ContactSubmissionModel } from "@/server/db/models/contact";
import { toErrorResponse } from "@/server/errors/to-response";
import { createRequestId } from "@/server/logging";
import { assertSameOrigin } from "@/server/security/origin";

const bodySchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(180),
  subject: z.string().trim().min(3).max(160),
  message: z.string().trim().min(10).max(5000),
});

export async function POST(request: NextRequest) {
  const requestId = createRequestId();
  try {
    assertSameOrigin(request);
    const body = bodySchema.parse(await request.json());
    await connectMongo();

    const forwarded = request.headers.get("x-forwarded-for") || "";
    const ip = forwarded.split(",")[0]?.trim() || "unknown";
    const ipHash = createHash("sha256").update(ip).digest("hex").slice(0, 24);

    const doc = await ContactSubmissionModel.create({
      name: body.name,
      email: body.email.toLowerCase(),
      subject: body.subject,
      message: body.message,
      status: "new",
      source: "website",
      ipHash,
      userAgent: (request.headers.get("user-agent") || "").slice(0, 300) || null,
    });

    return NextResponse.json(
      {
        ok: true,
        requestId,
        id: String(doc._id),
      },
      { status: 201 },
    );
  } catch (error) {
    return toErrorResponse(error, requestId);
  }
}
