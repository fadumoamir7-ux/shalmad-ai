/**
 * Normalize roles to user|admin and ensure accountStatus.
 * Usage: node --env-file=.env.local scripts/migrate-superadmin.mjs
 */
import mongoose from "mongoose";

const uri = process.env.MONGODB_URI;
if (!uri) {
  console.error("MONGODB_URI is required");
  process.exit(1);
}

await mongoose.connect(uri);
const users = mongoose.connection.collection("users");

const superResult = await users.updateMany(
  { role: "superadmin" },
  { $set: { role: "admin" } },
);
console.log(
  `roles superadmin→admin: matched=${superResult.matchedCount} modified=${superResult.modifiedCount}`,
);

const customerResult = await users.updateMany(
  { role: "customer" },
  { $set: { role: "user" } },
);
console.log(
  `roles customer→user: matched=${customerResult.matchedCount} modified=${customerResult.modifiedCount}`,
);

const statusResult = await users.updateMany(
  { accountStatus: { $exists: false } },
  { $set: { accountStatus: "active" } },
);
console.log(
  `accountStatus backfill: matched=${statusResult.matchedCount} modified=${statusResult.modifiedCount}`,
);

await mongoose.disconnect();
console.log("migration complete");
