/**
 * Upsert HufanUGC live pricing tiers into SHALMAD Plan collection.
 * Source: https://hufanugc.com/pricing (CDP extract, 2026-12-06)
 *
 * Usage: node --env-file=.env.local scripts/upsert-hufan-plans.mjs
 */
import mongoose from "mongoose";

const uri = process.env.MONGODB_URI;
if (!uri) {
  console.error("MONGODB_URI missing");
  process.exit(1);
}

/** Extracted from hufanugc.com/pricing via browser CDP */
const PLANS = [
  {
    name: "Mini",
    slug: "mini",
    description:
      "About 2 five-second videos with Seedance 2, or 14 images with OpenAI Image",
    monthlyPrice: 3,
    yearlyPrice: null,
    currency: "USD",
    billingPeriod: "monthly",
    includedCredits: 300,
    bonusCredits: 0,
    approxVideosLabel: "≈ 2 videos",
    maxConcurrentGenerations: 1,
    maxImageResolution: "1024x1024",
    videoDurationLimitSec: 15,
    generationHistoryDays: 7,
    savedPresets: false,
    commercialUse: true,
    priorityProcessing: false,
    featured: false,
    status: "active",
    displayOrder: 10,
    badge: null,
    features: [
      "All 3 image models",
      "Director prompt improver",
      "Commercial use",
      "All video models except Seedance 2.5",
      "1 generation at a time",
      "Standard generation queue",
      "7-day generation history",
      "GPT chat · Medium thinking",
    ],
  },
  {
    name: "Basic",
    slug: "basic",
    description:
      "About 7 five-second videos with Seedance 2, or 42 images with OpenAI Image",
    monthlyPrice: 9,
    yearlyPrice: null,
    currency: "USD",
    billingPeriod: "monthly",
    includedCredits: 900,
    bonusCredits: 0,
    approxVideosLabel: "≈ 7 videos",
    maxConcurrentGenerations: 1,
    maxImageResolution: "1024x1024",
    videoDurationLimitSec: 15,
    generationHistoryDays: 7,
    savedPresets: false,
    commercialUse: true,
    priorityProcessing: false,
    featured: false,
    status: "active",
    displayOrder: 20,
    badge: null,
    features: [
      "All 3 image models",
      "Director prompt improver",
      "Commercial use",
      "All video models except Seedance 2.5",
      "1 generation at a time",
      "Standard generation queue",
      "7-day generation history",
      "GPT chat · Medium thinking",
    ],
  },
  {
    name: "Starter",
    slug: "starter",
    description:
      "About 25 five-second videos with Seedance 2, or 138 images with OpenAI Image",
    monthlyPrice: 29,
    yearlyPrice: null,
    currency: "USD",
    billingPeriod: "monthly",
    includedCredits: 2900,
    bonusCredits: 0,
    approxVideosLabel: "≈ 25 videos",
    maxConcurrentGenerations: 1,
    maxImageResolution: "1024x1024",
    videoDurationLimitSec: 30,
    generationHistoryDays: 7,
    savedPresets: false,
    commercialUse: true,
    priorityProcessing: false,
    featured: false,
    status: "active",
    displayOrder: 30,
    badge: null,
    features: [
      "All 3 image models",
      "Director prompt improver",
      "Commercial use",
      "Access to all video models (incl. Seedance 2.5)",
      "1 generation at a time",
      "Standard generation queue",
      "7-day generation history",
      "Claude Opus 5.5 & Sonnet 5.5 in AI Chat",
      "GPT High and Max thinking",
    ],
  },
  {
    name: "Creator",
    slug: "creator",
    description:
      "About 51 five-second videos with Seedance 2, or 280 images with OpenAI Image",
    monthlyPrice: 59,
    yearlyPrice: null,
    currency: "USD",
    billingPeriod: "monthly",
    includedCredits: 5900,
    bonusCredits: 0,
    approxVideosLabel: "≈ 51 videos",
    maxConcurrentGenerations: 2,
    maxImageResolution: "1024x1024",
    videoDurationLimitSec: 30,
    generationHistoryDays: 30,
    savedPresets: true,
    commercialUse: true,
    priorityProcessing: true,
    featured: true,
    status: "active",
    displayOrder: 40,
    badge: "Popular",
    features: [
      "All 3 image models",
      "Director prompt improver",
      "Commercial use",
      "Access to all video models",
      "2 simultaneous generations",
      "Priority generation queue",
      "30-day generation history",
      "Saved generation presets",
      "Claude Fable 5.2, Opus 5.5 & Sonnet 5.5",
      "GPT High and Max thinking",
    ],
  },
  {
    name: "Studio",
    slug: "studio",
    description:
      "About 86 five-second videos with Seedance 2, or 471 images with OpenAI Image",
    monthlyPrice: 99,
    yearlyPrice: null,
    currency: "USD",
    billingPeriod: "monthly",
    includedCredits: 9900,
    bonusCredits: 0,
    approxVideosLabel: "≈ 86 videos",
    maxConcurrentGenerations: 4,
    maxImageResolution: "1024x1024",
    videoDurationLimitSec: 30,
    generationHistoryDays: 90,
    savedPresets: true,
    commercialUse: true,
    priorityProcessing: true,
    featured: false,
    status: "active",
    displayOrder: 50,
    badge: "Best for teams",
    features: [
      "All 3 image models",
      "Director prompt improver",
      "Commercial use",
      "Access to all video models",
      "Up to 4 simultaneous generations",
      "Highest generation priority",
      "90-day generation history",
      "Saved generation presets",
      "Claude Fable 5.2, Opus 5.5 & Sonnet 5.5",
      "GPT High and Max thinking",
    ],
  },
];

const planSchema = new mongoose.Schema(
  {
    name: String,
    slug: { type: String, unique: true },
    description: String,
    monthlyPrice: Number,
    yearlyPrice: Number,
    currency: String,
    billingPeriod: String,
    includedCredits: Number,
    bonusCredits: Number,
    maxConcurrentGenerations: Number,
    maxImageResolution: String,
    videoDurationLimitSec: Number,
    generationHistoryDays: Number,
    savedPresets: Boolean,
    commercialUse: Boolean,
    priorityProcessing: Boolean,
    featured: Boolean,
    approxVideosLabel: String,
    status: String,
    features: [String],
    displayOrder: Number,
    badge: String,
  },
  { timestamps: true },
);

async function main() {
  await mongoose.connect(uri);
  const Plan = mongoose.models.Plan || mongoose.model("Plan", planSchema);

  for (const plan of PLANS) {
    const result = await Plan.findOneAndUpdate(
      { slug: plan.slug },
      { $set: plan },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
    console.log(`upserted ${result.slug} → ${result.name} ($${result.monthlyPrice}, ${result.includedCredits} credits)`);
  }

  const active = await Plan.countDocuments({ status: "active" });
  console.log(`done. active plans in DB: ${active}`);
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
