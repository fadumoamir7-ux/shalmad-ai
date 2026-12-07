import mongoose from "mongoose";
import { hash, Algorithm } from "@node-rs/argon2";

const uri = process.env.MONGODB_URI;
if (!uri) {
  console.error("MONGODB_URI missing");
  process.exit(1);
}

const email = "shalmad@gmail.com";
const password = "12345678";
const username = "shalmad";

const passwordHash = await hash(password, {
  algorithm: Algorithm.Argon2id,
  memoryCost: 19456,
  timeCost: 2,
  parallelism: 1,
  outputLen: 32,
});

await mongoose.connect(uri);
const users = mongoose.connection.collection("users");
const wallets = mongoose.connection.collection("creditwallets");

const existing = await users.findOne({ email });
let userId;

if (existing) {
  await users.updateOne(
    { _id: existing._id },
    {
      $set: {
        username,
        name: "SHALMAD",
        passwordHash,
        role: "admin",
        accountStatus: "active",
        deletedAt: null,
        updatedAt: new Date(),
      },
    },
  );
  userId = existing._id;
  console.log("updated existing user to admin:", String(userId));
} else {
  const result = await users.insertOne({
    email,
    username,
    name: "SHALMAD",
    passwordHash,
    role: "admin",
    accountStatus: "active",
    emailVerifiedAt: null,
    lastLoginAt: null,
    deletedAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  });
  userId = result.insertedId;
  console.log("created admin user:", String(userId));
}

const wallet = await wallets.findOne({ userId });
if (!wallet) {
  await wallets.insertOne({
    userId,
    balance: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
  });
  console.log("credit wallet created");
} else {
  console.log("credit wallet exists, balance=", wallet.balance);
}

await mongoose.disconnect();
console.log("done. sign in with", email);
