export const instant = false;

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { hashPassword, shouldRehashPassword, verifyPassword } from "@/server/auth/password";
import {
  homePathForRole,
  isBootstrapAdminEmail,
  normalizeStoredRole,
} from "@/server/auth/roles";
import { createSession } from "@/server/auth/session";
import { connectMongo } from "@/server/db/mongoose";
import { UserModel } from "@/server/db/models/user";
import { AppError } from "@/server/errors/app-error";
import { toErrorResponse } from "@/server/errors/to-response";
import { createRequestId } from "@/server/logging";
import { requireEnv } from "@/server/env";
import { rateLimit } from "@/server/security/rate-limit";
import { assertSameOrigin } from "@/server/security/origin";
import { logAuthEvent } from "@/server/security/auth-events";

const bodySchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1).max(128),
});

const GENERIC_AUTH_ERROR = "Email or password is incorrect.";

export async function POST(request: NextRequest) {
  const requestId = createRequestId();
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  try {
    requireEnv("AUTH_SECRET");
    assertSameOrigin(request);

    // Login throttling: per-IP and per-email (after parse).
    rateLimit({ key: `login:ip:${ip}`, limit: 20, windowMs: 15 * 60 * 1000 });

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

    // Never accept a client-supplied role on login.
    if (json && typeof json === "object" && "role" in json) {
      throw new AppError({
        category: "validation",
        code: "role_not_allowed",
        publicMessage: "Role cannot be supplied during login.",
      });
    }

    const body = bodySchema.parse(json);
    const email = body.email.toLowerCase();
    rateLimit({ key: `login:email:${email}`, limit: 10, windowMs: 15 * 60 * 1000 });

    await connectMongo();

    const user = await UserModel.findOne({
      email,
      deletedAt: null,
    }).select("+passwordHash");

    // Constant-ish failure path: same public message whether missing or wrong.
    if (!user?.passwordHash) {
      logAuthEvent("auth.login.failure", {
        requestId,
        email,
        ip,
        reason: "unknown_user",
      });
      throw new AppError({
        category: "auth",
        code: "invalid_credentials",
        publicMessage: GENERIC_AUTH_ERROR,
      });
    }

    const valid = await verifyPassword(body.password, user.passwordHash);
    if (!valid) {
      logAuthEvent("auth.login.failure", {
        requestId,
        email,
        ip,
        userId: String(user._id),
        reason: "bad_password",
      });
      throw new AppError({
        category: "auth",
        code: "invalid_credentials",
        publicMessage: GENERIC_AUTH_ERROR,
      });
    }

    if (user.accountStatus === "disabled") {
      logAuthEvent("auth.login.failure", {
        requestId,
        email,
        ip,
        userId: String(user._id),
        reason: "account_disabled",
      });
      throw new AppError({
        category: "forbidden",
        code: "account_disabled",
        publicMessage: "This account has been disabled. Contact support.",
      });
    }

    if (isBootstrapAdminEmail(user.email) && normalizeStoredRole(user.role) !== "admin") {
      user.role = "admin";
    }

    user.lastLoginAt = new Date();

    // Transparent upgrade from legacy bcrypt → Argon2id after successful verify.
    if (shouldRehashPassword(user.passwordHash)) {
      user.passwordHash = await hashPassword(body.password);
    }

    if (user.isModified()) {
      await user.save();
    }

    const role = normalizeStoredRole(user.role);

    // Rotate session id: createSession deletes prior sessions then issues a new cookie.
    await createSession(String(user._id));

    logAuthEvent("auth.login.success", {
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
          username: (user as { username?: string }).username || user.name,
          name: user.name,
          role,
        },
        redirectTo: homePathForRole(role),
        requestId,
      },
      { headers: { "x-request-id": requestId } },
    );
  } catch (error) {
    if (error instanceof AppError && error.code === "rate_limited") {
      logAuthEvent("auth.rate_limited", { requestId, ip, reason: "login" });
    }
    return toErrorResponse(error, requestId);
  }
}
