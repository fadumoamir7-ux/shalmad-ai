import assert from "node:assert/strict";
import test from "node:test";

test("R2 object keys are scoped to the owning user", async () => {
  const { buildObjectKey } = await import("@/lib/storage-keys");
  const key = buildObjectKey("userA", "image", "product.png");
  assert.match(key, /^users\/userA\/image\//);
  assert.doesNotMatch(key, /userB/);
});

test("AppError auth category maps to 401", async () => {
  const { AppError } = await import("@/server/errors/app-error");
  const error = new AppError({ category: "auth" });
  assert.equal(error.status, 401);
});
