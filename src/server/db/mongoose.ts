import "server-only";

import mongoose from "mongoose";

import { AppError } from "@/server/errors/app-error";
import { getEnv } from "@/server/env";

type MongooseCache = {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
};

declare global {
  // eslint-disable-next-line no-var
  var __shalmad_mongoose: MongooseCache | undefined;
}

const cache: MongooseCache = global.__shalmad_mongoose ?? { conn: null, promise: null };
global.__shalmad_mongoose = cache;

export async function connectMongo() {
  const uri = getEnv().MONGODB_URI;
  if (!uri) {
    throw new AppError({
      category: "dependency",
      code: "mongodb_unconfigured",
      publicMessage: "The database is not configured yet.",
    });
  }

  if (cache.conn) return cache.conn;

  if (!cache.promise) {
    cache.promise = mongoose
      .connect(uri, {
        bufferCommands: false,
      })
      .then((m) => m)
      .catch((error) => {
        cache.promise = null;
        throw new AppError({
          category: "dependency",
          code: "mongodb_unavailable",
          publicMessage: "Something went wrong. Please try again.",
          cause: error,
        });
      });
  }

  cache.conn = await cache.promise;
  return cache.conn;
}

export function isMongoConfigured() {
  return Boolean(getEnv().MONGODB_URI);
}
