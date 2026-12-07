import { Schema, models, model } from "mongoose";

const generationSchema = new Schema(
  {
    ownerId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    projectId: { type: Schema.Types.ObjectId, ref: "Project", default: null },
    type: {
      type: String,
      enum: [
        "director",
        "chat",
        "text_to_video",
        "image_to_video",
        "product_ugc",
        "image",
        "motion_control",
      ],
      required: true,
      index: true,
    },
    modelSlug: { type: String, required: true },
    status: {
      type: String,
      enum: ["queued", "running", "completed", "failed", "cancelled"],
      default: "queued",
      index: true,
    },
    inputs: { type: Schema.Types.Mixed, default: {} },
    providerJobId: { type: String },
    pollingUrl: { type: String },
    outputAssetIds: [{ type: Schema.Types.ObjectId, ref: "Asset" }],
    creditsReserved: { type: Number, default: 0 },
    creditsCharged: { type: Number, default: 0 },
    refunded: { type: Boolean, default: false },
    errorCode: { type: String },
    safeErrorMessage: { type: String },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

generationSchema.index({ ownerId: 1, createdAt: -1 });
generationSchema.index({ status: 1, updatedAt: -1 });

export const GenerationModel = models.Generation || model("Generation", generationSchema);
