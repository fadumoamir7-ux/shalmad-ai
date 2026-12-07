export const instant = false;

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { recordAdminActivity } from "@/server/admin/activity";
import { requireAdmin } from "@/server/auth/session";
import { connectMongo } from "@/server/db/mongoose";
import { UserModel } from "@/server/db/models/user";
import { getEnv } from "@/server/env";
import { AppError } from "@/server/errors/app-error";
import { toErrorResponse } from "@/server/errors/to-response";
import { createRequestId } from "@/server/logging";
import { assertSameOrigin } from "@/server/security/origin";
import { isR2Configured } from "@/server/storage/r2";

const bodySchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .min(3)
    .max(32)
    .regex(/^[a-z0-9._-]+$/, "Username may only use letters, numbers, dots, underscores, and hyphens.")
    .optional(),
  avatarUrl: z.union([z.string().url(), z.literal(""), z.null()]).optional(),
});

function publicBaseUrl() {
  return getEnv().R2_PUBLIC_BASE_URL?.replace(/\/$/, "") || null;
}

async function loadProfile(userId: string) {
  await connectMongo();
  const user = await UserModel.findOne({ _id: userId, deletedAt: null }).lean();
  if (!user) {
    throw new AppError({ category: "not_found", code: "user_not_found" });
  }
  return {
    id: String(user._id),
    email: user.email,
    name: user.name,
    username: (user as { username?: string }).username || user.name,
    avatarUrl: (user as { avatarUrl?: string | null }).avatarUrl || null,
    role: user.role,
    accountStatus: (user as { accountStatus?: string }).accountStatus || "active",
    emailVerifiedAt: user.emailVerifiedAt || null,
    lastLoginAt: user.lastLoginAt || null,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

export async function GET() {
  const requestId = createRequestId();
  try {
    const admin = await requireAdmin();
    const profile = await loadProfile(admin.id);
    return NextResponse.json({
      ok: true,
      requestId,
      profile,
      storage: {
        r2Configured: isR2Configured(),
        publicBaseUrl: publicBaseUrl(),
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
    await connectMongo();

    const user = await UserModel.findOne({ _id: admin.id, deletedAt: null });
    if (!user) {
      throw new AppError({ category: "not_found", code: "user_not_found" });
    }

    if (body.username && body.username !== ((user as { username?: string }).username || "").toLowerCase()) {
      const taken = await UserModel.findOne({
        username: body.username,
        _id: { $ne: user._id },
        deletedAt: null,
      })
        .select("_id")
        .lean();
      if (taken) {
        throw new AppError({
          category: "conflict",
          code: "username_taken",
          publicMessage: "That username is already taken.",
        });
      }
      (user as { username?: string }).username = body.username;
    }

    if (typeof body.name === "string") user.name = body.name;
    if (body.avatarUrl !== undefined) {
      (user as { avatarUrl?: string | null }).avatarUrl = body.avatarUrl || null;
    }

    await user.save();

    await recordAdminActivity({
      adminId: admin.id,
      action: "profile.updated",
      targetType: "user",
      targetId: admin.id,
      meta: {
        name: body.name,
        username: body.username,
        avatarChanged: body.avatarUrl !== undefined,
      },
    });

    const profile = await loadProfile(admin.id);
    return NextResponse.json({
      ok: true,
      requestId,
      profile,
      storage: {
        r2Configured: isR2Configured(),
        publicBaseUrl: publicBaseUrl(),
      },
    });
  } catch (error) {
    return toErrorResponse(error, requestId);
  }
}
