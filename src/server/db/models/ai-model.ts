import { Schema, models, model } from "mongoose";

const aiModelSchema = new Schema(
  {
    slug: { type: String, required: true, unique: true },
    displayName: { type: String, required: true },
    provider: { type: String, required: true },
    gateway: { type: String, default: "openrouter" },
    modality: { type: String, enum: ["chat", "image", "video"], required: true, index: true },
    enabled: { type: Boolean, default: false, index: true },
    available: { type: Boolean, default: false },
    inputTypes: [{ type: String, enum: ["text", "image", "video"] }],
    outputTypes: [{ type: String, enum: ["text", "image", "video"] }],
    aspectRatios: [String],
    durationsSeconds: [Number],
    resolutions: [String],
    audioSupported: { type: Boolean, default: false },
    supportsMotionControl: { type: Boolean, default: false },
    creditCosts: { type: Schema.Types.Mixed, default: {} },
    pricingNote: { type: String },
    unavailableReason: { type: String },
    rawCapabilities: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true },
);

export const AIModelModel = models.AIModel || model("AIModel", aiModelSchema);
