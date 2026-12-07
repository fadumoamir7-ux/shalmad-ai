import { Schema, models, model, type InferSchemaType } from "mongoose";

const notificationSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    message: { type: String, required: true },
    type: {
      type: String,
      enum: ["info", "success", "warning", "alert"],
      default: "info",
    },
    audience: {
      type: String,
      enum: ["all", "selected", "plan"],
      required: true,
    },
    planId: { type: Schema.Types.ObjectId, ref: "Plan", default: null },
    recipientIds: [{ type: Schema.Types.ObjectId, ref: "User" }],
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    deliveryStatus: {
      type: String,
      enum: ["queued", "sent", "failed"],
      default: "sent",
    },
    recipientCount: { type: Number, default: 0 },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

notificationSchema.index({ createdAt: -1 });

export type NotificationDocument = InferSchemaType<typeof notificationSchema> & {
  _id: Schema.Types.ObjectId;
};

export const NotificationModel =
  models.Notification || model("Notification", notificationSchema);
