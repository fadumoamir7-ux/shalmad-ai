import "server-only";

import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { nanoid } from "nanoid";

import { getEnv } from "@/server/env";
import { AppError } from "@/server/errors/app-error";
import { isR2Configured } from "@/server/storage/r2";

export async function persistRemoteFileToR2(input: {
  userId: string;
  sourceUrl: string;
  kind: "image" | "video";
  mimeType: string;
  headers?: Record<string, string>;
}) {
  if (!isR2Configured()) {
    throw new AppError({
      category: "dependency",
      code: "r2_unconfigured",
      publicMessage: "File storage is not configured yet.",
    });
  }

  const env = getEnv();
  const response = await fetch(input.sourceUrl, {
    headers: input.headers,
    redirect: "follow",
  });
  if (!response.ok) {
    throw new AppError({
      category: "dependency",
      code: "remote_fetch_failed",
      publicMessage: "We couldn't save the generated file. Please try again later.",
    });
  }

  const bytes = Buffer.from(await response.arrayBuffer());
  const key = `users/${input.userId}/${input.kind}/generated-${nanoid(12)}`;

  const client = new S3Client({
    region: "auto",
    endpoint: env.R2_ENDPOINT,
    credentials: {
      accessKeyId: env.R2_ACCESS_KEY_ID!,
      secretAccessKey: env.R2_SECRET_ACCESS_KEY!,
    },
  });

  await client.send(
    new PutObjectCommand({
      Bucket: env.R2_BUCKET,
      Key: key,
      Body: bytes,
      ContentType: input.mimeType,
    }),
  );

  return { key, sizeBytes: bytes.byteLength };
}

export async function persistBytesToR2(input: {
  userId: string;
  bytes: Buffer;
  kind: "image" | "video";
  mimeType: string;
}) {
  if (!isR2Configured()) {
    throw new AppError({
      category: "dependency",
      code: "r2_unconfigured",
      publicMessage: "File storage is not configured yet.",
    });
  }

  const env = getEnv();
  const key = `users/${input.userId}/${input.kind}/generated-${nanoid(12)}`;

  const client = new S3Client({
    region: "auto",
    endpoint: env.R2_ENDPOINT,
    credentials: {
      accessKeyId: env.R2_ACCESS_KEY_ID!,
      secretAccessKey: env.R2_SECRET_ACCESS_KEY!,
    },
  });

  await client.send(
    new PutObjectCommand({
      Bucket: env.R2_BUCKET,
      Key: key,
      Body: input.bytes,
      ContentType: input.mimeType,
    }),
  );

  return { key, sizeBytes: input.bytes.byteLength };
}

export function publicUrlForKey(key: string): string | null {
  const base = getEnv().R2_PUBLIC_BASE_URL?.replace(/\/$/, "");
  return base ? `${base}/${key}` : null;
}
