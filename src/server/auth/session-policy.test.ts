import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";

describe("session policy", () => {
  it("defaults SESSION_TTL_DAYS to 7 in env schema", () => {
    const envSource = readFileSync(
      join(dirname(fileURLToPath(import.meta.url)), "../env.ts"),
      "utf8",
    );
    assert.match(envSource, /SESSION_TTL_DAYS:[\s\S]*?\.default\(7\)/);
  });

  it("requires server-side expiry comparison, not cookie-only trust", () => {
    const sessionSource = readFileSync(
      join(dirname(fileURLToPath(import.meta.url)), "session.ts"),
      "utf8",
    );
    assert.match(sessionSource, /expiresAt:\s*\{\s*\$gt:\s*now\s*\}/);
    assert.match(sessionSource, /SessionModel\.deleteMany\(\{\s*userId\s*\}\)/);
    assert.match(sessionSource, /httpOnly:\s*true/);
    assert.match(sessionSource, /sameSite:\s*"lax"/);
  });
});
