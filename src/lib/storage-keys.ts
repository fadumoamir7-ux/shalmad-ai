import { nanoid } from "nanoid";

export function buildObjectKey(userId: string, kind: "image" | "video", filename: string) {
  const safe = filename.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 80);
  return `users/${userId}/${kind}/${nanoid(12)}-${safe}`;
}
