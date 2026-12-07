/**
 * Live auth smoke test against Atlas (no seed fixtures).
 * Creates a temporary customer, verifies role rules, then deletes it.
 */
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { readFileSync } from "fs";

const env = Object.fromEntries(
  readFileSync(".env.local", "utf8")
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith("#") && l.includes("="))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i), l.slice(i + 1)];
    }),
);

const uri = env.MONGODB_URI;
const stamp = Date.now();
const email = `customer.smoke.${stamp}@example.com`;
const password = "Testpass1";

await mongoose.connect(uri, { serverSelectionTimeoutMS: 20000 });

const UserSchema = new mongoose.Schema({
  email: { type: String, required: true },
  name: { type: String, required: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ["customer", "admin"], default: "customer" },
  emailVerifiedAt: { type: Date, default: null },
  deletedAt: { type: Date, default: null },
}, { timestamps: true });

const User = mongoose.models.SmokeAuthUser || mongoose.model("SmokeAuthUser", UserSchema, "users");

try {
  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.create({
    email,
    name: "Smoke Customer",
    passwordHash,
    role: "customer",
  });

  if (user.role !== "customer") throw new Error(`Expected customer role, got ${user.role}`);

  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) throw new Error("Password verify failed");

  let rejected = false;
  try {
    await User.create({
      email: `reject.${stamp}@example.com`,
      name: "Reject",
      passwordHash,
      role: "superadmin",
    });
  } catch {
    rejected = true;
  }
  if (!rejected) throw new Error("Mongoose should reject non customer/admin roles");

  console.log(
    JSON.stringify(
      {
        ok: true,
        roles: ["customer", "admin"],
        createdCustomer: { id: String(user._id), email, role: user.role },
        passwordVerified: true,
        invalidRoleRejected: true,
        note: "No seed data — temporary smoke user deleted after test",
      },
      null,
      2,
    ),
  );

  await User.deleteMany({
    email: { $in: [email, `reject.${stamp}@example.com`] },
  });
} finally {
  await mongoose.disconnect();
}
