import "server-only";

import { createHash, randomBytes } from "crypto";
import { io } from "next/cache";
import { cookies } from "next/headers";

import {
  isBootstrapAdminEmail,
  normalizeStoredRole,
  type UserRole,
} from "@/server/auth/roles";
import { getEnv, requireEnv } from "@/server/env";
import { AppError } from "@/server/errors/app-error";
import { connectMongo } from "@/server/db/mongoose";
import { SessionModel } from "@/server/db/models/session";
import { UserModel } from "@/server/db/models/user";
import { logAuthEvent } from "@/server/security/auth-events";

export const SESSION_COOKIE = "shalmad_session";

export type AuthUser = {
  id: string;
  email: string;
  username: string;
  name: string;
  role: UserRole;
  emailVerifiedAt: Date | null;
};

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function sessionExpiryDate() {
  const days = getEnv().SESSION_TTL_DAYS;
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
}

function cookieOptions(expires: Date) {
  return {
    httpOnly: true as const,
    sameSite: "lax" as const,
    secure: getEnv().NODE_ENV === "production",
    path: "/",
    expires,
  };
}

/**
 * Create a new session and set the auth cookie.
 * Rotates by invalidating prior sessions for this user (session fixation defense).
 */
export async function createSession(userId: string) {
  requireEnv("AUTH_SECRET");
  await connectMongo();

  // Invalidate existing sessions for this account (rotation / fixation defense).
  await SessionModel.deleteMany({ userId });

  const token = randomBytes(32).toString("hex");
  const tokenHash = hashToken(token);
  const expiresAt = sessionExpiryDate();

  await SessionModel.create({
    userId,
    tokenHash,
    expiresAt,
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, cookieOptions(expiresAt));

  return { expiresAt };
}

export async function destroySession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (token) {
    try {
      await connectMongo();
      await SessionModel.deleteOne({ tokenHash: hashToken(token) });
    } catch {
      // Cookie clearing still proceeds.
    }
  }
  cookieStore.set(SESSION_COOKIE, "", cookieOptions(new Date(0)));
}

/** Destroy every server session for a user (e.g. after privilege change). */
export async function destroyAllSessionsForUser(userId: string) {
  await connectMongo();
  await SessionModel.deleteMany({ userId });
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  if (!getEnv().MONGODB_URI || !getEnv().AUTH_SECRET) return null;

  // Exclude session expiry clock from Cache Components prerender shell.
  await io();
  await connectMongo();
  const now = new Date();
  const session = await SessionModel.findOne({
    tokenHash: hashToken(token),
    expiresAt: { $gt: now },
  }).lean();

  if (!session) {
    if (token) {
      logAuthEvent("auth.session.expired", { reason: "missing_or_expired" });
    }
    return null;
  }

  const user = await UserModel.findOne({
    _id: session.userId,
    deletedAt: null,
  });

  if (!user) return null;

  // Keep bootstrap admin emails in sync without seeding accounts.
  if (isBootstrapAdminEmail(user.email) && normalizeStoredRole(user.role) !== "admin") {
    user.role = "admin";
    await user.save();
  }

  const username = (user as { username?: string }).username || user.name;

  return {
    id: String(user._id),
    email: user.email,
    username,
    name: user.name,
    role: normalizeStoredRole(user.role),
    emailVerifiedAt: user.emailVerifiedAt ?? null,
  };
}

export async function requireUser(): Promise<AuthUser> {
  const user = await getCurrentUser();
  if (!user) {
    throw new AppError({ category: "auth", code: "unauthenticated" });
  }
  return user;
}

/** Authenticated app user (USER or ADMIN). */
export async function requireAppUser(): Promise<AuthUser> {
  return requireUser();
}

/** @deprecated Prefer requireAppUser — kept for studio call sites. */
export async function requireCustomer(): Promise<AuthUser> {
  return requireAppUser();
}

export async function requireAdmin(): Promise<AuthUser> {
  const user = await requireUser();
  if (user.role !== "admin") {
    logAuthEvent("auth.forbidden", {
      userId: user.id,
      email: user.email,
      role: user.role,
      reason: "admin_required",
    });
    throw new AppError({
      category: "forbidden",
      code: "admin_required",
      status: 403,
      publicMessage: "You do not have permission to access admin tools.",
    });
  }
  return user;
}
