/**
 * Migration: username field + customer → user roles.
 * Usage (from shalmad-web): node --env-file=.env.local scripts/migrate-auth-rbac.mjs
 */
import mongoose from "mongoose";

const uri = process.env.MONGODB_URI;
if (!uri) {
  console.error("MONGODB_URI is required");
  process.exit(1);
}

await mongoose.connect(uri);
const users = mongoose.connection.collection("users");

const roleResult = await users.updateMany(
  { role: "customer" },
  { $set: { role: "user" } },
);
console.log(`roles customer→user: matched=${roleResult.matchedCount} modified=${roleResult.modifiedCount}`);

const missingUsername = await users.find({ username: { $exists: false } }).toArray();
let usernameUpdated = 0;
for (const doc of missingUsername) {
  const base = String(doc.name || doc.email?.split("@")[0] || "user")
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, "_")
    .replace(/_+/g, "_")
    .slice(0, 24) || "user";
  let candidate = base.length >= 3 ? base : `${base}_user`;
  let n = 0;
  while (await users.findOne({ username: candidate, _id: { $ne: doc._id } })) {
    n += 1;
    candidate = `${base}_${n}`.slice(0, 32);
  }
  await users.updateOne(
    { _id: doc._id },
    { $set: { username: candidate, name: doc.name || candidate } },
  );
  usernameUpdated += 1;
}
console.log(`usernames backfilled: ${usernameUpdated}`);

await users.createIndex({ username: 1 }, { unique: true });
await users.createIndex({ email: 1 }, { unique: true });
console.log("indexes ensured");

await mongoose.disconnect();
console.log("migration complete");
