import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { normalizeStoredRole } from "@/lib/user-roles";

describe("privilege escalation defenses", () => {
  it("never elevates arbitrary strings to admin", () => {
    assert.equal(normalizeStoredRole("admin"), "admin");
    assert.equal(normalizeStoredRole("superadmin"), "admin");
    assert.equal(normalizeStoredRole("ADMIN"), "user");
    assert.equal(normalizeStoredRole("superuser"), "user");
    assert.equal(normalizeStoredRole(null), "user");
  });

  it("maps legacy customer to user without granting admin", () => {
    assert.equal(normalizeStoredRole("customer"), "user");
  });
});
