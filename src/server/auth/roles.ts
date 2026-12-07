import "server-only";

import {
  homePathForRole,
  isUserRole,
  normalizeStoredRole,
  type UserRole,
} from "@/lib/user-roles";
import { getEnv } from "@/server/env";

export {
  USER_ROLES,
  isUserRole,
  normalizeStoredRole,
  homePathForRole,
  isAdminRole,
  type UserRole,
} from "@/lib/user-roles";

/**
 * Public registration always creates USER.
 * Optional ADMIN_EMAILS bootstrap promotes matching emails to ADMIN.
 */
export function roleForNewRegistration(email: string): UserRole {
  return isBootstrapAdminEmail(email) ? "admin" : "user";
}

export function isBootstrapAdminEmail(email: string): boolean {
  const configured = getEnv().ADMIN_EMAILS ?? [];
  const normalized = email.trim().toLowerCase();
  return configured.some((entry) => entry === normalized);
}

export function assertAssignableRole(role: unknown): UserRole {
  if (!isUserRole(role)) {
    throw new Error("Invalid role");
  }
  return role;
}

export { homePathForRole as defaultHomePath };
