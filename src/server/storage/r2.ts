import "server-only";

import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { getEnv, requireEnv } from "@/server/env";
import { AppError } from "@/server/errors/app-error";
import { buildObjectKey } from "@/lib/storage-keys";

export { buildObjectKey };

const ALLOWED_MIME = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "video/mp4",
  "video/webm",
  "video/quicktime",
]);

const MAX_BYTES = {
  image: 15 * 1024 * 1024,
  video: 200 * 1024 * 1024,
};

function getClient() {
  const env = getEnv();
  if (
    !env.R2_ACCOUNT_ID ||
    !env.R2_ACCESS_KEY_ID ||
    !env.R2_SECRET_ACCESS_KEY ||
    !env.R2_BUCKET ||
    !env.R2_ENDPOINT
  ) {
    throw new AppError({
      category: "dependency",
      code: "r2_unconfigured",
      publicMessage: "File storage is not configured yet.",
    });
  }

  return {
    client: new S3Client({
      region: "auto",
      endpoint: env.R2_ENDPOINT,
      credentials: {
        accessKeyId: env.R2_ACCESS_KEY_ID,
        secretAccessKey: env.R2_SECRET_ACCESS_KEY,
      },
    }),
    bucket: env.R2_BUCKET,
  };
}

export function isR2Configured() {
  const env = getEnv();
  return Boolean(
    env.R2_ACCOUNT_ID &&
      env.R2_ACCESS_KEY_ID &&
      env.R2_SECRET_ACCESS_KEY &&
      env.R2_BUCKET &&
      env.R2_ENDPOINT,
  );
}

export function validateUpload(input: { mimeType: string; sizeBytes: number; kind: "image" | "video" }) {
  if (!ALLOWED_MIME.has(input.mimeType)) {
    throw new AppError({
      category: "validation",
      code: "invalid_mime",
      publicMessage: "That file type is not supported.",
    });
  }
  const limit = MAX_BYTES[input.kind];
  if (input.sizeBytes <= 0 || input.sizeBytes > limit) {
    throw new AppError({
      category: "validation",
      code: "invalid_file_size",
      publicMessage: "That file is too large.",
    });
  }
}

export async function createPresignedUpload(input: {
  userId: string;
  kind: "image" | "video";
  mimeType: string;
  sizeBytes: number;
  filename: string;
  expiresInSeconds?: number;
}) {
  validateUpload(input);
  const { client, bucket } = getClient();
  const key = buildObjectKey(input.userId, input.kind, input.filename);

  const command = new PutObjectCommand({
    Bucket: bucket,
    Key: key,
    ContentType: input.mimeType,
    ContentLength: input.sizeBytes,
  });

  const url = await getSignedUrl(client, command, {
    expiresIn: input.expiresInSeconds ?? 600,
  });

  return { key, url, bucket };
}

export async function createPresignedDownload(input: {
  key: string;
  ownerId: string;
  expiresInSeconds?: number;
}) {
  if (!input.key.startsWith(`users/${input.ownerId}/`)) {
    throw new AppError({ category: "forbidden", code: "asset_forbidden" });
  }

  const { client, bucket } = getClient();
  const command = new GetObjectCommand({
    Bucket: bucket,
    Key: input.key,
  });

  const url = await getSignedUrl(client, command, {
    expiresIn: input.expiresInSeconds ?? 600,
  });

  return { url };
}

export async function deleteObject(key: string) {
  const { client, bucket } = getClient();
  await client.send(
    new DeleteObjectCommand({
      Bucket: bucket,
      Key: key,
    }),
  );
}

export function requireR2Bucket() {
  return requireEnv("R2_BUCKET");
}
