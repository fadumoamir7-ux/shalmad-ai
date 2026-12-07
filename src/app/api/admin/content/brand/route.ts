export const instant = false;

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { recordAdminActivity } from "@/server/admin/activity";
import { requireAdmin } from "@/server/auth/session";
import { connectMongo } from "@/server/db/mongoose";
import { PlatformSettingsModel } from "@/server/db/models/platform-settings";
import { getEnv } from "@/server/env";
import { toErrorResponse } from "@/server/errors/to-response";
import { createRequestId } from "@/server/logging";
import { assertSameOrigin } from "@/server/security/origin";
import { isR2Configured } from "@/server/storage/r2";

const bodySchema = z.object({
  logoDarkUrl: z.string().optional(),
  logoLightUrl: z.string().optional(),
  faviconDarkUrl: z.string().optional(),
  faviconLightUrl: z.string().optional(),
});

async function getOrCreateSettings() {
  await connectMongo();
  let doc = await PlatformSettingsModel.findOne({ key: "platform" });
  if (!doc) {
    doc = await PlatformSettingsModel.create({ key: "platform" });
  }
  return doc;
}

function brandPayload(doc: InstanceType<typeof PlatformSettingsModel>) {
  const anyDoc = doc as {
    logoDarkUrl?: string;
    logoLightUrl?: string;
    faviconDarkUrl?: string;
    faviconLightUrl?: string;
    logoUrl?: string;
    faviconUrl?: string;
    updatedAt?: Date;
  };
  return {
    logoDarkUrl: anyDoc.logoDarkUrl || anyDoc.logoUrl || "",
    logoLightUrl: anyDoc.logoLightUrl || anyDoc.logoUrl || "",
    faviconDarkUrl: anyDoc.faviconDarkUrl || anyDoc.faviconUrl || "",
    faviconLightUrl: anyDoc.faviconLightUrl || anyDoc.faviconUrl || "",
    updatedAt: anyDoc.updatedAt,
  };
}

export async function GET() {
  const requestId = createRequestId();
  try {
    await requireAdmin();
    const settings = await getOrCreateSettings();
    return NextResponse.json({
      ok: true,
      requestId,
      brand: brandPayload(settings),
      storage: {
        r2Configured: isR2Configured(),
        publicBaseUrl: getEnv().R2_PUBLIC_BASE_URL?.replace(/\/$/, "") || null,
      },
    });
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

    if (body.logoDarkUrl !== undefined) {
      settings.set("logoDarkUrl", body.logoDarkUrl);
      settings.logoUrl = body.logoDarkUrl || settings.logoUrl;
    }
    if (body.logoLightUrl !== undefined) settings.set("logoLightUrl", body.logoLightUrl);
    if (body.faviconDarkUrl !== undefined) {
      settings.set("faviconDarkUrl", body.faviconDarkUrl);
      settings.faviconUrl = body.faviconDarkUrl || settings.faviconUrl;
    }
    if (body.faviconLightUrl !== undefined) settings.set("faviconLightUrl", body.faviconLightUrl);

    await settings.save();
    await recordAdminActivity({
      adminId: admin.id,
      action: "content.brand_updated",
      targetType: "platform_settings",
      targetId: String(settings._id),
      meta: body,
    });
    return NextResponse.json({
      ok: true,
      requestId,
      brand: brandPayload(settings),
      storage: {
        r2Configured: isR2Configured(),
        publicBaseUrl: getEnv().R2_PUBLIC_BASE_URL?.replace(/\/$/, "") || null,
      },
    });
  } catch (error) {
    return toErrorResponse(error, requestId);
  }
}
