import "server-only";

import { connectMongo } from "@/server/db/mongoose";
import { AIModelModel } from "@/server/db/models/ai-model";
import { isOpenRouterConfigured } from "@/server/ai/openrouter/client";
import { openRouterProvider } from "@/server/ai/openrouter";
import { isAutoEnabledPlatformModel } from "@/server/ai/platform-models";

let lastAutoSyncAt = 0;
let syncInFlight: Promise<{ synced: number; enabled: number; reason: string }> | null = null;
const AUTO_SYNC_TTL_MS = 5 * 60 * 1000;

export async function syncOpenRouterModels(options?: { forceEnablePlatform?: boolean }) {
  if (!isOpenRouterConfigured()) {
    return { synced: 0, enabled: 0, reason: "openrouter_unconfigured" as const };
  }

  await connectMongo();
  const models = await openRouterProvider.listModels();
  let synced = 0;
  let enabled = 0;
  const forceEnable = options?.forceEnablePlatform !== false;

  for (const model of models) {
    const autoEnable = forceEnable && isAutoEnabledPlatformModel(model.slug);
    await AIModelModel.findOneAndUpdate(
      { slug: model.slug },
      {
        $set: {
          displayName: model.displayName,
          provider: model.provider,
          gateway: "openrouter",
          modality: model.modality,
          available: model.available,
          inputTypes: model.inputTypes,
          outputTypes: model.outputTypes,
          aspectRatios: model.aspectRatios,
          durationsSeconds: model.durationsSeconds,
          resolutions: model.resolutions,
          audioSupported: model.audioSupported,
          supportsMotionControl: model.supportsMotionControl,
          pricingNote: model.pricingNote,
          unavailableReason: model.unavailableReason,
          rawCapabilities: model,
          ...(autoEnable ? { enabled: true } : {}),
        },
        ...(!autoEnable
          ? {
              $setOnInsert: {
                enabled: false,
              },
            }
          : {}),
      },
      { upsert: true },
    );
    synced += 1;
    if (autoEnable) enabled += 1;
  }

  if (forceEnable) {
    const stored = await AIModelModel.find({}).select({ slug: 1 }).lean();
    for (const row of stored) {
      if (!isAutoEnabledPlatformModel(row.slug)) continue;
      await AIModelModel.updateOne(
        { slug: row.slug },
        { $set: { enabled: true, available: true } },
      );
      enabled += 1;
    }
  }

  lastAutoSyncAt = Date.now();
  return { synced, enabled, reason: "ok" as const };
}

function kickBackgroundSync() {
  if (syncInFlight) return;
  syncInFlight = syncOpenRouterModels({ forceEnablePlatform: true })
    .catch(() => ({ synced: 0, enabled: 0, reason: "sync_failed" }))
    .finally(() => {
      syncInFlight = null;
    });
}

/** Prefer fast DB reads for studio. Sync OpenRouter in the background when stale. */
export async function ensurePlatformModelsSynced(options?: { force?: boolean }) {
  if (!isOpenRouterConfigured()) {
    return { synced: 0, enabled: 0, reason: "openrouter_unconfigured" as const };
  }

  await connectMongo();
  const ready = await AIModelModel.countDocuments({
    enabled: true,
    available: true,
    modality: { $in: ["image", "video", "chat"] },
  });

  const stale = Date.now() - lastAutoSyncAt > AUTO_SYNC_TTL_MS;

  if (options?.force && ready === 0) {
    return syncOpenRouterModels({ forceEnablePlatform: true });
  }

  if (ready > 0) {
    if (stale || options?.force) kickBackgroundSync();
    return { synced: 0, enabled: ready, reason: "cached" as const };
  }

  // First run / empty catalog — must wait once.
  if (syncInFlight) return syncInFlight;
  return syncOpenRouterModels({ forceEnablePlatform: true });
}

export async function findEnabledModelForTool(tool: string) {
  await ensurePlatformModelsSynced();
  await connectMongo();

  const query: Record<string, unknown> = { enabled: true, available: true };

  switch (tool) {
    case "text_to_video":
    case "product_ugc":
      query.modality = "video";
      query.inputTypes = "text";
      break;
    case "image_to_video":
      query.modality = "video";
      query.inputTypes = "image";
      break;
    case "motion_control":
      query.modality = "video";
      query.supportsMotionControl = true;
      break;
    case "image":
      query.modality = "image";
      break;
    case "director":
    case "chat":
      query.modality = "chat";
      break;
    default:
      return null;
  }

  return AIModelModel.findOne(query).lean();
}

export async function findUsableModelBySlug(slug: string) {
  await ensurePlatformModelsSynced();
  await connectMongo();

  const model = await AIModelModel.findOne({ slug, available: true }).lean();
  if (!model) return null;

  if (model.enabled || isAutoEnabledPlatformModel(model.slug)) {
    if (!model.enabled) {
      await AIModelModel.updateOne({ slug }, { $set: { enabled: true } });
    }
    return { ...model, enabled: true };
  }

  return null;
}
