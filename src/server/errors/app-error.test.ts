import assert from "node:assert/strict";
import test from "node:test";

import { AppError, isAppError } from "@/server/errors/app-error";

test("AppError uses safe public messages", () => {
  const error = new AppError({ category: "dependency", code: "openrouter_error" });
  assert.equal(error.status, 502);
  assert.match(error.publicMessage, /unavailable|try again/i);
  assert.equal(isAppError(error), true);
});

test("validation errors do not leak internals", () => {
  const error = new AppError({
    category: "internal",
    cause: new Error("MongoServerSelectionError: secret-host"),
  });
  assert.doesNotMatch(error.publicMessage, /Mongo|secret-host/i);
});
