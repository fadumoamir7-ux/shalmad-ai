import { Schema, models, model } from "mongoose";

const creditWalletSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    balance: { type: Number, required: true, default: 0, min: 0 },
  },
  { timestamps: true },
);

const creditTransactionSchema = new Schema(
  {
    walletId: { type: Schema.Types.ObjectId, ref: "CreditWallet", required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    type: {
      type: String,
      enum: ["reserve", "capture", "refund", "adjust", "grant", "deduct", "plan_grant"],
      required: true,
    },
    amount: { type: Number, required: true },
    balanceAfter: { type: Number, required: true },
    refType: { type: String },
    refId: { type: String },
    idempotencyKey: { type: String, required: true, unique: true },
    note: { type: String },
    adminId: { type: Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

creditTransactionSchema.index({ userId: 1, createdAt: -1 });

export const CreditWalletModel = models.CreditWallet || model("CreditWallet", creditWalletSchema);
export const CreditTransactionModel =
  models.CreditTransaction || model("CreditTransaction", creditTransactionSchema);
