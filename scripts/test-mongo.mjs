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
const safe = uri.replace(/\/\/[^:]+:[^@]+@/, "//***:***@");
console.log("Connecting to Atlas...", safe);

try {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 20000 });
  const ping = await mongoose.connection.db.admin().command({ ping: 1 });
  console.log(
    JSON.stringify(
      {
        ok: true,
        ping: ping.ok,
        db: mongoose.connection.name,
        host: mongoose.connection.host,
      },
      null,
      2,
    ),
  );
  await mongoose.disconnect();
  process.exit(0);
} catch (e) {
  console.error("CONNECT_FAILED:", e.message);
  process.exit(1);
}
