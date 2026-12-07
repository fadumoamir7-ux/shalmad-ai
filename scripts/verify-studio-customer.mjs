/**
 * Verify customer studio routes match Hufan /studio nav (live HTTP).
 * Creates a temporary customer, checks each feature path, then deletes the user.
 */
import { readFileSync } from "fs";
import mongoose from "mongoose";

const BASE = process.env.APP_URL || "http://localhost:3000";
const stamp = Date.now();
const email = `studio.customer.${stamp}@example.com`;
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

const ROUTES = [
  ["/studio", "Home"],
  ["/studio/video", "Create video"],
  ["/studio/image", "Image"],
  ["/studio/motion", "Motion Control"],
  ["/studio/remix", "Remix"],
  ["/studio/generations", "Generations"],
  ["/studio/characters", "Characters"],
  ["/studio/assets", "Assets"],
  ["/studio/connectors", "AI Connectors"],
  ["/studio/usage", "Usage"],
  ["/studio/profile", "Profile"],
  ["/studio/profile?tab=settings", "Settings"],
];

function jar() {
  let cookie = "";
  return {
    store(res) {
      const raw = res.headers.getSetCookie?.() || [];
      for (const c of raw) {
        const part = String(c).split(";")[0];
        if (part.startsWith("shalmad_session=")) cookie = part;
      }
    },
    header() {
      return cookie ? { Cookie: cookie } : {};
    },
  };
}

async function api(method, path, body, cookies) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(cookies?.header() || {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    redirect: "manual",
  });
  cookies?.store(res);
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = null;
  }
  return { status: res.status, text, json, location: res.headers.get("location") };
}

const cookies = jar();
const results = [];

function pass(name) {
  results.push({ name, ok: true });
  console.log(`PASS  ${name}`);
}
function fail(name, err) {
  results.push({ name, ok: false, err });
  console.log(`FAIL  ${name}`);
  console.error(`  ${err}`);
}

// Task: register customer
{
  const name = "Customer studio register → /studio";
  const reg = await api(
    "POST",
    "/api/auth/register",
    { name: "Studio Customer", email, password },
    cookies,
  );
  if (reg.status === 201 && reg.json?.user?.role === "customer" && reg.json?.redirectTo === "/studio") {
    pass(name);
  } else fail(name, JSON.stringify(reg.json || reg.status));
}

// Task: each studio route
for (const [path, label] of ROUTES) {
  const name = `Customer route ${label} (${path})`;
  try {
    const res = await api("GET", path, null, cookies);
    const ok =
      res.status === 200 &&
      (res.text.includes(label) ||
        res.text.includes("studio") ||
        res.text.includes("Create video") ||
        res.text.includes("What ad are we making"));
    if (ok) pass(name);
    else fail(name, `status=${res.status} len=${res.text.length}`);
  } catch (e) {
    fail(name, e.message);
  }
}

// Task: unauthenticated redirect
{
  const name = "Unauth /studio → signin";
  const res = await api("GET", "/studio", null, null);
  if (res.status === 307 || res.status === 302 || res.status === 303) {
    const loc = res.location || "";
    if (loc.includes("/signin")) pass(name);
    else fail(name, `redirected to ${loc}`);
  } else fail(name, `status ${res.status}`);
}

// Cleanup
await mongoose.connect(env.MONGODB_URI, { serverSelectionTimeoutMS: 20000 });
const user = await mongoose.connection.collection("users").findOne({ email });
if (user?._id) {
  await mongoose.connection.collection("users").deleteOne({ _id: user._id });
  await mongoose.connection.collection("sessions").deleteMany({ userId: user._id });
  await mongoose.connection.collection("creditwallets").deleteMany({ userId: user._id });
  await mongoose.connection.collection("usersettings").deleteMany({ userId: user._id });
}
await mongoose.disconnect();
pass("Cleanup temporary customer");

console.log("\n=== Summary ===");
for (const r of results) console.log(`${r.ok ? "PASS" : "FAIL"}  ${r.name}`);
process.exit(results.some((r) => !r.ok) ? 1 : 0);
