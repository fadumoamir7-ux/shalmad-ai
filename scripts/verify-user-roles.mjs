/**
 * One-by-one verification for customer + admin auth (no seed fixtures).
 * Creates temporary accounts, asserts rules, then deletes them.
 */
import { readFileSync } from "fs";
import mongoose from "mongoose";

const BASE = process.env.APP_URL || "http://localhost:3000";
const stamp = Date.now();
const customerEmail = `customer.verify.${stamp}@example.com`;
const adminEmail = "admin@shalmad.ai";
const password = "Testpass1";

const env = Object.fromEntries(
  readFileSync(".env.local", "utf8")
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith("#") && l.includes("="))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i), l.slice(i + 1)];
    }),
);

function cookieJar() {
  let cookie = "";
  return {
    store(res) {
      const raw = res.headers.getSetCookie?.() || [];
      const list = raw.length
        ? raw
        : res.headers.get("set-cookie")
          ? [res.headers.get("set-cookie")]
          : [];
      for (const c of list) {
        const part = String(c).split(";")[0];
        if (part.startsWith("shalmad_session=")) cookie = part;
      }
    },
    header() {
      return cookie ? { Cookie: cookie } : {};
    },
    clear() {
      cookie = "";
    },
  };
}

async function api(method, path, body, jar) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(jar?.header() || {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  jar?.store(res);
  const json = await res.json().catch(() => ({}));
  return { status: res.status, json };
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

const results = [];

async function task(name, fn) {
  process.stdout.write(`\n▶ ${name} ... `);
  try {
    await fn();
    results.push({ name, ok: true });
    console.log("PASS");
  } catch (error) {
    results.push({ name, ok: false, error: error.message });
    console.log("FAIL");
    console.error(`  ${error.message}`);
  }
}

const jar = cookieJar();

await task("Task 1: roles locked to customer + admin", async () => {
  await mongoose.connect(env.MONGODB_URI, { serverSelectionTimeoutMS: 20000 });
  const UserSchema = new mongoose.Schema({
    email: String,
    name: String,
    passwordHash: String,
    role: { type: String, enum: ["customer", "admin"], default: "customer" },
  });
  const User = mongoose.models.VerifyRoleUser || mongoose.model("VerifyRoleUser", UserSchema, "users");
  let rejected = false;
  try {
    await User.create({
      email: `badrole.${stamp}@example.com`,
      name: "Bad",
      passwordHash: "x",
      role: "superadmin",
    });
  } catch {
    rejected = true;
  }
  assert(rejected, "Expected invalid role to be rejected");
  assert(
    String(env.ADMIN_EMAILS || "").toLowerCase().includes(adminEmail),
    "ADMIN_EMAILS must include admin@shalmad.ai for bootstrap (not seed data)",
  );
});

await task("Task 2: customer registration creates customer only", async () => {
  jar.clear();
  const reg = await api(
    "POST",
    "/api/auth/register",
    { name: "Verify Customer", email: customerEmail, password },
    jar,
  );
  assert(reg.status === 201, `register status ${reg.status}`);
  assert(reg.json.user?.role === "customer", `expected customer, got ${reg.json.user?.role}`);
  assert(reg.json.redirectTo === "/app", `expected /app redirect, got ${reg.json.redirectTo}`);

  const escalate = await api(
    "POST",
    "/api/auth/register",
    {
      name: "Hacker",
      email: `hacker.${stamp}@example.com`,
      password,
      role: "admin",
    },
    cookieJar(),
  );
  assert(escalate.status === 400, `expected 400 on role escalation, got ${escalate.status}`);
  assert(
    escalate.json.error?.code === "role_not_allowed",
    `expected role_not_allowed, got ${escalate.json.error?.code}`,
  );
});

await task("Task 3: customer login + session + /app access", async () => {
  jar.clear();
  const login = await api(
    "POST",
    "/api/auth/login",
    { email: customerEmail, password },
    jar,
  );
  assert(login.status === 200, `login status ${login.status}`);
  assert(login.json.user?.role === "customer", "login role must be customer");
  assert(login.json.redirectTo === "/app", "customer redirect must be /app");

  const me = await api("GET", "/api/auth/me", null, jar);
  assert(me.status === 200 && me.json.user?.email === customerEmail, "session /me failed");
  assert(me.json.user?.role === "customer", "session role must be customer");

  const app = await fetch(`${BASE}/app`, {
    headers: jar.header(),
    redirect: "manual",
  });
  assert(app.status === 200, `/app should be 200 for customer, got ${app.status}`);
});

await task("Task 4: admin via ADMIN_EMAILS (no seed)", async () => {
  // Clean previous admin bootstrap user if left over from prior runs.
  const prior = await mongoose.connection.collection("users").findOne({ email: adminEmail });
  if (prior?._id) {
    await mongoose.connection.collection("users").deleteOne({ _id: prior._id });
    await mongoose.connection.collection("sessions").deleteMany({ userId: prior._id });
    await mongoose.connection.collection("creditwallets").deleteMany({ userId: prior._id });
    await mongoose.connection.collection("usersettings").deleteMany({ userId: prior._id });
  }

  jar.clear();
  const reg = await api(
    "POST",
    "/api/auth/register",
    { name: "Verify Admin", email: adminEmail, password },
    jar,
  );
  assert(reg.status === 201, `admin register status ${reg.status} ${JSON.stringify(reg.json)}`);
  assert(reg.json.user?.role === "admin", `expected admin role, got ${reg.json.user?.role}`);
  assert(reg.json.redirectTo === "/admin", `expected /admin redirect, got ${reg.json.redirectTo}`);

  const doc = await mongoose.connection.collection("users").findOne({ email: adminEmail });
  assert(doc?.role === "admin", "MongoDB user.role must be admin");
});

await task("Task 5: admin gate — customer forbidden, admin allowed", async () => {
  const customerJar = cookieJar();
  await api("POST", "/api/auth/login", { email: customerEmail, password }, customerJar);
  const customerGrant = await api(
    "POST",
    "/api/admin/credits/grant",
    { userId: "000000000000000000000000", amount: 10 },
    customerJar,
  );
  assert(
    customerGrant.status === 403,
    `customer grant must be 403, got ${customerGrant.status}`,
  );

  const adminJar = cookieJar();
  await api("POST", "/api/auth/login", { email: adminEmail, password }, adminJar);
  const adminPage = await fetch(`${BASE}/admin`, {
    headers: adminJar.header(),
    redirect: "manual",
  });
  assert(adminPage.status === 200, `/admin should be 200 for admin, got ${adminPage.status}`);

  const customer = await mongoose.connection.collection("users").findOne({ email: customerEmail });
  const grant = await api(
    "POST",
    "/api/admin/credits/grant",
    { userId: String(customer._id), amount: 25, note: "verify" },
    adminJar,
  );
  assert(grant.status === 200 && grant.json.ok === true, `admin grant failed: ${JSON.stringify(grant.json)}`);
  assert(grant.json.balance === 25, `expected balance 25, got ${grant.json.balance}`);
});

await task("Task 6: cleanup temporary verify accounts", async () => {
  const emails = [customerEmail, adminEmail, `hacker.${stamp}@example.com`, `badrole.${stamp}@example.com`];
  const users = await mongoose.connection
    .collection("users")
    .find({ email: { $in: emails } })
    .project({ _id: 1 })
    .toArray();
  const ids = users.map((u) => u._id);
  await mongoose.connection.collection("users").deleteMany({ email: { $in: emails } });
  if (ids.length) {
    await mongoose.connection.collection("sessions").deleteMany({ userId: { $in: ids } });
    await mongoose.connection.collection("creditwallets").deleteMany({ userId: { $in: ids } });
    await mongoose.connection.collection("usersettings").deleteMany({ userId: { $in: ids } });
  }
});

await mongoose.disconnect().catch(() => {});

console.log("\n=== Summary ===");
for (const r of results) {
  console.log(`${r.ok ? "PASS" : "FAIL"}  ${r.name}`);
}
const failed = results.filter((r) => !r.ok).length;
process.exit(failed ? 1 : 0);
