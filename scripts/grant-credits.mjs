import fs from "node:fs";
import mongoose from "mongoose";

const env = Object.fromEntries(
  fs
    .readFileSync(".env.local", "utf8")
    .split(/\r?\n/)
    .filter((line) => line && !line.startsWith("#") && line.includes("="))
    .map((line) => {
      const i = line.indexOf("=");
      return [line.slice(0, i), line.slice(i + 1)];
    }),
);

await mongoose.connect(env.MONGODB_URI);
const result = await mongoose.connection.db.collection("creditwallets").updateMany(
  {},
  { $set: { balance: 500 } },
);
console.log(result);
await mongoose.disconnect();
