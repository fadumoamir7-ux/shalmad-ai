import { Schema, models, model, type InferSchemaType } from "mongoose";

const planSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, default: "" },
    monthlyPrice: { type: Number, required: true, min: 0 },
    yearlyPrice: { type: Number, default: null, min: 0 },
    currency: { type: String, required: true, default: "USD", uppercase: true, trim: true },
    billingPeriod: {
      type: String,
      enum: ["monthly", "yearly", "both"],
      default: "monthly",
    },
    includedCredits: { type: Number, required: true, min: 0 },
    bonusCredits: { type: Number, default: 0, min: 0 },
    maxConcurrentGenerations: { type: Number, default: 1, min: 1 },
    maxImageResolution: { type: String, default: "1024x1024" },
    videoDurationLimitSec: { type: Number, default: 15, min: 1 },
    generationHistoryDays: { type: Number, default: 7, min: 1 },
    savedPresets: { type: Boolean, default: false },
    commercialUse: { type: Boolean, default: true },
    priorityProcessing: { type: Boolean, default: false },
    featured: { type: Boolean, default: false },
    approxVideosLabel: { type: String, default: "" },
    status: {
      type: String,
      enum: ["active", "inactive", "archived"],
      default: "active",
      index: true,
    },
    features: { type: [String], default: [] },
    displayOrder: { type: Number, default: 0, index: true },
    badge: { type: String, default: null },
  },
  { timestamps: true },
);

planSchema.index({ status: 1, displayOrder: 1 });

export type PlanDocument = InferSchemaType<typeof planSchema> & { _id: Schema.Types.ObjectId };

export const PlanModel = models.Plan || model("Plan", planSchema);
