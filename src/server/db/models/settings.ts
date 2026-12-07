import { Schema, models, model } from "mongoose";

const userSettingsSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    theme: { type: String, enum: ["system", "light", "dark"], default: "system" },
    defaultAspectRatio: { type: String, default: "9:16" },
    defaults: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true },
);

const systemSettingsSchema = new Schema(
  {
    key: { type: String, required: true, unique: true, default: "global" },
    creditsEnabled: { type: Boolean, default: true },
    maintenanceMode: { type: Boolean, default: false },
    directorModelSlug: { type: String },
    chatModelSlug: { type: String },
    config: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true },
);

const adminActivitySchema = new Schema(
  {
    adminId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    action: { type: String, required: true },
    targetType: { type: String },
    targetId: { type: String },
    meta: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

export const UserSettingsModel = models.UserSettings || model("UserSettings", userSettingsSchema);
export const SystemSettingsModel =
  models.SystemSettings || model("SystemSettings", systemSettingsSchema);
export const AdminActivityModel =
  models.AdminActivity || model("AdminActivity", adminActivitySchema);
