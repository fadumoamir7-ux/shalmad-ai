import { Schema, models, model, type InferSchemaType } from "mongoose";

const subscriptionSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    planId: { type: Schema.Types.ObjectId, ref: "Plan", required: true, index: true },
    /** Snapshot of plan fields at assignment time (survives plan edits/archive). */
    planSnapshot: {
      name: String,
      slug: String,
      monthlyPrice: Number,
      yearlyPrice: Number,
      currency: String,
      billingPeriod: String,
      includedCredits: Number,
      bonusCredits: Number,
    },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: "USD" },
    billingPeriod: { type: String, enum: ["monthly", "yearly"], default: "monthly" },
    status: {
      type: String,
      enum: ["active", "cancelled", "expired", "suspended", "pending"],
      default: "pending",
      index: true,
    },
    startsAt: { type: Date, required: true },
    expiresAt: { type: Date, required: true, index: true },
    paymentId: { type: Schema.Types.ObjectId, ref: "Payment", default: null },
    paymentReference: { type: String, default: null },
    cancelledAt: { type: Date, default: null },
    suspendedAt: { type: Date, default: null },
    meta: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true },
);

subscriptionSchema.index({ userId: 1, status: 1, expiresAt: -1 });

export type SubscriptionDocument = InferSchemaType<typeof subscriptionSchema> & {
  _id: Schema.Types.ObjectId;
};

export const SubscriptionModel = models.Subscription || model("Subscription", subscriptionSchema);
