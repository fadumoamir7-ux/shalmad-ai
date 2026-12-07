export const instant = false;

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { recordAdminActivity } from "@/server/admin/activity";
import { requireAdmin } from "@/server/auth/session";
import { connectMongo } from "@/server/db/mongoose";
import { PlatformSettingsModel } from "@/server/db/models/platform-settings";
import { toErrorResponse } from "@/server/errors/to-response";
import { createRequestId } from "@/server/logging";
import { assertSameOrigin } from "@/server/security/origin";

const bodySchema = z.object({
  platformName: z.string().trim().min(2).max(80).optional(),
  logoUrl: z.string().optional(),
  currency: z.string().trim().min(3).max(8).optional(),
  registrationEnabled: z.boolean().optional(),
  maintenanceMode: z.boolean().optional(),
  paymentInstructions: z.string().max(5000).optional(),
  paymentMethods: z.array(z.string()).optional(),
  defaultCreditsOnRegister: z.number().int().min(0).optional(),
  legalTermsUrl: z.string().optional(),
  legalPrivacyUrl: z.string().optional(),
  legalAcceptableUseUrl: z.string().optional(),
});

async function getOrCreateSettings() {
  await connectMongo();
  let doc = await PlatformSettingsModel.findOne({ key: "platform" });
  if (!doc) {
    doc = await PlatformSettingsModel.create({ key: "platform" });
  }
  return doc;
}

export async function GET() {
  const requestId = createRequestId();
  try {
    await requireAdmin();
    const settings = await getOrCreateSettings();
    return NextResponse.json({ ok: true, requestId, settings });
  } catch (error) {
    return toErrorResponse(error, requestId);
  }
}

export async function PUT(request: NextRequest) {
  const requestId = createRequestId();
  try {
    assertSameOrigin(request);
    const admin = await requireAdmin();
    const body = bodySchema.parse(await request.json());
    const settings = await getOrCreateSettings();
    Object.assign(settings, body);
    await settings.save();
    await recordAdminActivity({
      adminId: admin.id,
      action: "settings.changed",
      targetType: "platform_settings",
      targetId: String(settings._id),
      meta: body,
    });
    return NextResponse.json({ ok: true, requestId, settings });
  } catch (error) {
    return toErrorResponse(error, requestId);
  }
}
