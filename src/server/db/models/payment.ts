import { Schema, models, model, type InferSchemaType } from "mongoose";

const paymentSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    type: {
      type: String,
      enum: ["subscription", "credits", "other"],
      required: true,
      index: true,
    },
    planId: { type: Schema.Types.ObjectId, ref: "Plan", default: null },
    creditPackageLabel: { type: String, default: null },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, required: true, default: "USD" },
    method: { type: String, default: "manual", trim: true },
    transactionReference: { type: String, required: true, trim: true, index: true },
    payerInfo: { type: String, default: "" },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
      index: true,
    },
    submittedAt: { type: Date, default: () => new Date() },
    verifiedAt: { type: Date, default: null },
    verifiedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    verificationNote: { type: String, default: "" },
    /** Idempotency: set when approval grants are applied. */
    fulfillmentKey: { type: String, unique: true, sparse: true },
    creditsGranted: { type: Number, default: 0 },
    subscriptionId: { type: Schema.Types.ObjectId, ref: "Subscription", default: null },
    meta: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true },
);

paymentSchema.index({ status: 1, submittedAt: -1 });
paymentSchema.index({ userId: 1, createdAt: -1 });

export type PaymentDocument = InferSchemaType<typeof paymentSchema> & {
  _id: Schema.Types.ObjectId;
};

export const PaymentModel = models.Payment || model("Payment", paymentSchema);
