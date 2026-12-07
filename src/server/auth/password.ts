import "server-only";

import { hash, verify } from "@node-rs/argon2";
import bcrypt from "bcryptjs";

import { passwordSchema } from "@/server/auth/password-policy";

export { passwordSchema };

/** OWASP-recommended Argon2id baseline (m=19456 KiB ≈ 19 MiB, t=2, p=1). */
const ARGON2_OPTIONS = {
  algorithm: 2, // Argon2id (avoid ambient const enum under isolatedModules)
  memoryCost: 19456,
  timeCost: 2,
  parallelism: 1,
  outputLen: 32,
};

export async function hashPassword(password: string) {
  return hash(password, ARGON2_OPTIONS);
}

/**
 * Verify Argon2id hashes. Legacy bcrypt hashes (`$2…`) still verify so existing
 * accounts keep working until users re-authenticate / rehash on next login.
 */
export async function verifyPassword(password: string, passwordHash: string) {
  if (passwordHash.startsWith("$2")) {
    return bcrypt.compare(password, passwordHash);
  }
  try {
    return await verify(passwordHash, password);
  } catch {
    return false;
  }
}

/** True when the stored hash should be upgraded to Argon2id after a successful login. */
export function shouldRehashPassword(passwordHash: string) {
  return passwordHash.startsWith("$2");
}
