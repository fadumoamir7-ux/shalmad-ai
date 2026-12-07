import { Schema, models, model } from "mongoose";

const assetSchema = new Schema(
  {
    ownerId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    kind: { type: String, enum: ["image", "video", "other"], required: true },
    r2Key: { type: String, required: true, unique: true },
    mimeType: { type: String, required: true },
    sizeBytes: { type: Number, required: true },
    width: { type: Number },
    height: { type: Number },
    durationSeconds: { type: Number },
    originalFilename: { type: String },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

assetSchema.index({ ownerId: 1, createdAt: -1 });

export const AssetModel = models.Asset || model("Asset", assetSchema);
