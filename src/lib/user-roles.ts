/** Canonical account roles. Exactly two roles: USER and ADMIN. */
export const USER_ROLES = ["user", "admin"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export function isUserRole(value: unknown): value is UserRole {
  return value === "user" || value === "admin";
}

/** Map stored/legacy values to a canonical role. Never trust client-supplied roles. */
export function normalizeStoredRole(role: unknown): UserRole {
  if (role === "admin" || role === "superadmin") return "admin";
  if (role === "user" || role === "customer") return "user";
  return "user";
}

export function homePathForRole(role: UserRole): string {
  return role === "admin" ? "/admin" : "/dashboard";
}

export function isAdminRole(role: unknown): boolean {
  return normalizeStoredRole(role) === "admin";
}
