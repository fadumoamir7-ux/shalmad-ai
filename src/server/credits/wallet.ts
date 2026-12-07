import "server-only";

import { Types } from "mongoose";

import { connectMongo } from "@/server/db/mongoose";
import { CreditTransactionModel, CreditWalletModel } from "@/server/db/models/credits";
import { AppError } from "@/server/errors/app-error";

async function getOrCreateWallet(userId: string) {
  await connectMongo();
  let wallet = await CreditWalletModel.findOne({ userId });
  if (!wallet) {
    wallet = await CreditWalletModel.create({ userId, balance: 0 });
  }
  return wallet;
}

export async function getWalletBalance(userId: string) {
  const wallet = await getOrCreateWallet(userId);
  return { walletId: String(wallet._id), balance: wallet.balance };
}

export async function reserveCredits(input: {
  userId: string;
  amount: number;
  refType: string;
  refId: string;
  idempotencyKey: string;
}) {
  if (input.amount < 0) {
    throw new AppError({ category: "validation", code: "invalid_credit_amount" });
  }
  if (input.amount === 0) {
    const wallet = await getOrCreateWallet(input.userId);
    return { walletId: String(wallet._id), balance: wallet.balance };
  }

  await connectMongo();
  const existing = await CreditTransactionModel.findOne({
    idempotencyKey: input.idempotencyKey,
  }).lean();
  if (existing) {
    return { walletId: String(existing.walletId), balance: existing.balanceAfter };
  }

  const wallet = await CreditWalletModel.findOneAndUpdate(
    { userId: input.userId, balance: { $gte: input.amount } },
    { $inc: { balance: -input.amount } },
    { new: true },
  );

  if (!wallet) {
    throw new AppError({
      category: "conflict",
      code: "insufficient_credits",
      publicMessage: "You do not have enough credits for this generation.",
    });
  }

  await CreditTransactionModel.create({
    walletId: wallet._id,
    userId: new Types.ObjectId(input.userId),
    type: "reserve",
    amount: -input.amount,
    balanceAfter: wallet.balance,
    refType: input.refType,
    refId: input.refId,
    idempotencyKey: input.idempotencyKey,
  });

  return { walletId: String(wallet._id), balance: wallet.balance };
}

export async function refundCreditsOnce(input: {
  userId: string;
  amount: number;
  refType: string;
  refId: string;
  idempotencyKey: string;
}) {
  if (input.amount <= 0) return;

  await connectMongo();
  const existing = await CreditTransactionModel.findOne({
    idempotencyKey: input.idempotencyKey,
  }).lean();
  if (existing) return;

  const wallet = await CreditWalletModel.findOneAndUpdate(
    { userId: input.userId },
    { $inc: { balance: input.amount } },
    { new: true, upsert: true },
  );

  await CreditTransactionModel.create({
    walletId: wallet!._id,
    userId: new Types.ObjectId(input.userId),
    type: "refund",
    amount: input.amount,
    balanceAfter: wallet!.balance,
    refType: input.refType,
    refId: input.refId,
    idempotencyKey: input.idempotencyKey,
  });
}

export async function adminGrantCredits(input: {
  userId: string;
  amount: number;
  adminId: string;
  note?: string;
  idempotencyKey: string;
}) {
  if (input.amount <= 0) {
    throw new AppError({ category: "validation", code: "invalid_credit_amount" });
  }

  await connectMongo();
  const existing = await CreditTransactionModel.findOne({
    idempotencyKey: input.idempotencyKey,
  }).lean();
  if (existing) {
    return { balance: existing.balanceAfter };
  }

  const wallet = await CreditWalletModel.findOneAndUpdate(
    { userId: input.userId },
    { $inc: { balance: input.amount } },
    { new: true, upsert: true },
  );

  await CreditTransactionModel.create({
    walletId: wallet!._id,
    userId: new Types.ObjectId(input.userId),
    type: "grant",
    amount: input.amount,
    balanceAfter: wallet!.balance,
    refType: "admin",
    refId: input.adminId,
    idempotencyKey: input.idempotencyKey,
    note: input.note,
    adminId: input.adminId,
  });

  return { balance: wallet!.balance };
}

export async function adminDeductCredits(input: {
  userId: string;
  amount: number;
  adminId: string;
  note: string;
  idempotencyKey: string;
}) {
  if (input.amount <= 0) {
    throw new AppError({ category: "validation", code: "invalid_credit_amount" });
  }

  await connectMongo();
  const existing = await CreditTransactionModel.findOne({
    idempotencyKey: input.idempotencyKey,
  }).lean();
  if (existing) {
    return { balance: existing.balanceAfter };
  }

  const wallet = await CreditWalletModel.findOneAndUpdate(
    { userId: input.userId, balance: { $gte: input.amount } },
    { $inc: { balance: -input.amount } },
    { new: true },
  );

  if (!wallet) {
    throw new AppError({
      category: "conflict",
      code: "insufficient_credits",
      publicMessage: "User does not have enough credits to deduct.",
    });
  }

  await CreditTransactionModel.create({
    walletId: wallet._id,
    userId: new Types.ObjectId(input.userId),
    type: "deduct",
    amount: -input.amount,
    balanceAfter: wallet.balance,
    refType: "admin",
    refId: input.adminId,
    idempotencyKey: input.idempotencyKey,
    note: input.note,
    adminId: input.adminId,
  });

  return { balance: wallet.balance };
}
