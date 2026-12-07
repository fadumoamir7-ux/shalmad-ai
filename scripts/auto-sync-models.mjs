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

function auto(slug) {
  const s = String(slug || "").toLowerCase();
  return (
    s.includes("gpt-image-2") ||
    s.includes("gemini-3-pro-image") ||
    s.startsWith("google/gemini-omni-1.2-flash") ||
    s.startsWith("bytedance/seedance-2.0") ||
    s.startsWith("bytedance/seedance-2.5") ||
    s.startsWith("kwaivgi/kling-v4.0") ||
    s.startsWith("anthropic/claude-sonnet-4") ||
    s.startsWith("anthropic/claude-3.5-sonnet") ||
    s.startsWith("openai/gpt-4.1") ||
    s.startsWith("openai/gpt-4o") ||
    s.startsWith("google/gemini-2.5-flash") ||
    s.startsWith("google/gemini-2.0-flash")
  );
}

const schema = new mongoose.Schema(
  {
    slug: String,
    displayName: String,
    provider: String,
    gateway: String,
    modality: String,
    enabled: Boolean,
    available: Boolean,
    inputTypes: [String],
    outputTypes: [String],
    aspectRatios: [String],
    durationsSeconds: [Number],
    resolutions: [String],
    audioSupported: Boolean,
    supportsMotionControl: Boolean,
    rawCapabilities: Object,
  },
  { timestamps: true },
);

const AI = mongoose.models.AIModel || mongoose.model("AIModel", schema);

const headers = {
  Authorization: `Bearer ${env.OPENROUTER_API_KEY}`,
  "Content-Type": "application/json",
};

await mongoose.connect(env.MONGODB_URI);

const [img, vid, chat] = await Promise.all([
  fetch("https://openrouter.ai/api/v1/images/models", { headers }).then((r) => r.json()),
  fetch("https://openrouter.ai/api/v1/videos/models", { headers })
    .then((r) => r.json())
    .catch(() => ({ data: [] })),
  fetch("https://openrouter.ai/api/v1/models", { headers }).then((r) => r.json()),
]);

const imageIds = new Set((img.data || []).map((m) => m.id));
let synced = 0;
let enabled = 0;

for (const raw of [...(img.data || []), ...(vid.data || [])]) {
  const slug = raw.id;
  if (!slug) continue;
  const modality = imageIds.has(slug) ? "image" : "video";
  const on = auto(slug);
  await AI.findOneAndUpdate(
    { slug },
    {
      $set: {
        displayName: raw.name || slug,
        provider: raw.owned_by || "openrouter",
        gateway: "openrouter",
        modality,
        available: true,
        enabled: on,
        inputTypes: modality === "image" ? ["text", "image"] : ["text", "image"],
        outputTypes: [modality],
        aspectRatios: raw.supported_aspect_ratios || ["1:1", "4:5", "9:16", "16:9"],
        resolutions: raw.supported_resolutions || [],
        durationsSeconds: raw.supported_durations || [],
        rawCapabilities: raw,
      },
    },
    { upsert: true },
  );
  if (on) enabled += 1;
  synced += 1;
}

for (const raw of (chat.data || []).filter((m) => auto(m.id))) {
  await AI.findOneAndUpdate(
    { slug: raw.id },
    {
      $set: {
        displayName: raw.name || raw.id,
        provider: raw.owned_by || "openrouter",
        gateway: "openrouter",
        modality: "chat",
        available: true,
        enabled: true,
        inputTypes: ["text"],
        outputTypes: ["text"],
      },
    },
    { upsert: true },
  );
  enabled += 1;
  synced += 1;
}

const imageModels = await AI.find({ modality: "image", enabled: true }).select("slug").lean();
console.log(
  JSON.stringify(
    {
      synced,
      enabled,
      imageModels: imageModels.map((m) => m.slug),
    },
    null,
    2,
  ),
);

await mongoose.disconnect();
