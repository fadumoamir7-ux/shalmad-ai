export const instant = false;

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { hashPassword, passwordSchema } from "@/server/auth/password";
import { homePathForRole, roleForNewRegistration } from "@/server/auth/roles";
import { createSession } from "@/server/auth/session";
import { connectMongo } from "@/server/db/mongoose";
import { CreditWalletModel } from "@/server/db/models/credits";
import { UserModel } from "@/server/db/models/user";
import { UserSettingsModel } from "@/server/db/models/settings";
import { AppError } from "@/server/errors/app-error";
import { toErrorResponse } from "@/server/errors/to-response";
import { createRequestId } from "@/server/logging";
import { requireEnv } from "@/server/env";
import { rateLimit } from "@/server/security/rate-limit";
import { assertSameOrigin } from "@/server/security/origin";
import { logAuthEvent } from "@/server/security/auth-events";

const usernameSchema = z
  .string()
  .trim()
  .min(3, "Username must be at least 3 characters.")
  .max(32, "Username is too long.")
  .regex(/^[a-zA-Z0-9_]+$/, "Username may only contain letters, numbers, and underscores.")
  .transform((value) => value.toLowerCase());

const bodySchema = z.object({
  username: usernameSchema,
  email: z.string().trim().email().max(200),
  password: passwordSchema,
});

export async function POST(request: NextRequest) {
  const requestId = createRequestId();
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  try {
    requireEnv("AUTH_SECRET");
    assertSameOrigin(request);
    rateLimit({ key: `register:${ip}`, limit: 8, windowMs: 15 * 60 * 1000 });

    let json: unknown;
    try {
      json = await request.json();
    } catch {
      throw new AppError({
        category: "validation",
        code: "validation_failed",
        publicMessage: "Request body must be valid JSON.",
      });
    }
    if (json && typeof json === "object" && "role" in json) {
      throw new AppError({
        category: "validation",
        code: "role_not_allowed",
        publicMessage: "Role cannot be set during registration.",
      });
    }

    const body = bodySchema.parse(json);
    const email = body.email.toLowerCase();
    const username = body.username;
    const role = roleForNewRegistration(email);

    await connectMongo();

    const existing = await UserModel.findOne({
      $or: [{ email }, { username }],
    }).lean();

    if (existing) {
      const takenEmail = existing.email === email;
      logAuthEvent("auth.register.conflict", {
        requestId,
        email,
        ip,
        reason: takenEmail ? "email_taken" : "username_taken",
      });
      throw new AppError({
        category: "conflict",
        code: takenEmail ? "email_taken" : "username_taken",
        publicMessage: takenEmail
          ? "An account with that email already exists."
          : "That username is already taken.",
      });
    }

    const passwordHash = await hashPassword(body.password);
    const user = await UserModel.create({
      username,
      name: username,
      email,
      passwordHash,
      role,
    });

    await Promise.all([
      CreditWalletModel.create({ userId: user._id, balance: 0 }),
      UserSettingsModel.create({ userId: user._id }),
    ]);

    await createSession(String(user._id));

    logAuthEvent("auth.register.success", {
      requestId,
      userId: String(user._id),
      email: user.email,
      role,
      ip,
    });

    return NextResponse.json(
      {
        ok: true,
        user: {
          id: String(user._id),
          email: user.email,
          username: user.username,
          name: user.name,
          role,
        },
        redirectTo: homePathForRole(role),
        requestId,
      },
      { status: 201, headers: { "x-request-id": requestId } },
    );
  } catch (error) {
    return toErrorResponse(error, requestId);
  }
}
