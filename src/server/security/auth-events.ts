import "server-only";

import { logInfo, logWarn } from "@/server/logging";

type AuthEvent =
  | "auth.register.success"
  | "auth.register.conflict"
  | "auth.login.success"
  | "auth.login.failure"
  | "auth.logout"
  | "auth.session.expired"
  | "auth.role.changed"
  | "auth.forbidden"
  | "auth.rate_limited";

/** Security audit log — never pass passwords, hashes, or raw tokens. */
export function logAuthEvent(
  event: AuthEvent,
  details: {
    requestId?: string;
    userId?: string;
    email?: string;
    role?: string;
    ip?: string;
    reason?: string;
    targetUserId?: string;
    fromRole?: string;
    toRole?: string;
  },
) {
  const payload = {
    event,
    category: "security",
    ...details,
    email: details.email ? details.email.toLowerCase() : undefined,
  };
  if (
    event === "auth.login.failure" ||
    event === "auth.forbidden" ||
    event === "auth.rate_limited" ||
    event === "auth.register.conflict"
  ) {
    logWarn(payload);
    return;
  }
  logInfo(payload);
}
