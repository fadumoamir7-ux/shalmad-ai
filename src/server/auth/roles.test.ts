import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  homePathForRole,
  isUserRole,
  normalizeStoredRole,
} from "@/lib/user-roles";

describe("RBAC roles", () => {
  it("only accepts user and admin as canonical roles", () => {
    assert.equal(isUserRole("user"), true);
    assert.equal(isUserRole("admin"), true);
    assert.equal(isUserRole("superadmin"), false);
    assert.equal(isUserRole("customer"), false);
  });

  it("normalizes legacy superadmin/customer values", () => {
    assert.equal(normalizeStoredRole("customer"), "user");
    assert.equal(normalizeStoredRole("admin"), "admin");
    assert.equal(normalizeStoredRole("superadmin"), "admin");
  });

  it("routes admin and user to the correct dashboards", () => {
    assert.equal(homePathForRole("admin"), "/admin");
    assert.equal(homePathForRole("user"), "/dashboard");
  });

  it("never trusts arbitrary client role strings as admin", () => {
    assert.equal(normalizeStoredRole("ADMIN"), "user");
    assert.equal(normalizeStoredRole({ role: "admin" }), "user");
    assert.equal(normalizeStoredRole("root"), "user");
  });
});
