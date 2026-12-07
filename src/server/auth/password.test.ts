import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { hash, verify } from "@node-rs/argon2";
import bcrypt from "bcryptjs";

import { passwordSchema } from "@/server/auth/password-policy";

const ARGON2_OPTIONS = {
  algorithm: 2, // Argon2id
  memoryCost: 19456,
  timeCost: 2,
  parallelism: 1,
  outputLen: 32,
};

describe("password hashing", () => {
  it("rejects weak passwords", () => {
    assert.equal(passwordSchema.safeParse("short").success, false);
    assert.equal(passwordSchema.safeParse("allletters").success, false);
    assert.equal(passwordSchema.safeParse("12345678").success, false);
    assert.equal(passwordSchema.safeParse("GoodPass1").success, true);
  });

  it("hashes with Argon2id and verifies", async () => {
    const hashed = await hash("GoodPass1", ARGON2_OPTIONS);
    assert.notEqual(hashed, "GoodPass1");
    assert.match(hashed, /^\$argon2id\$/);
    assert.equal(await verify(hashed, "GoodPass1"), true);
    assert.equal(await verify(hashed, "WrongPass1"), false);
  });

  it("still verifies legacy bcrypt hashes", async () => {
    const legacy = await bcrypt.hash("GoodPass1", 12);
    assert.equal(await bcrypt.compare("GoodPass1", legacy), true);
  });
});
