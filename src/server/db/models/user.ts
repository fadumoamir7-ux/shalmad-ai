import { Schema, models, model, type InferSchemaType } from "mongoose";

import { USER_ROLES } from "@/lib/user-roles";

const userSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    username: {
      type: String,
      lowercase: true,
      trim: true,
      minlength: 3,
      maxlength: 32,
    },
    name: { type: String, required: true, trim: true },
    avatarUrl: { type: String, default: null },
    passwordHash: { type: String, required: true, select: false },
    role: {
      type: String,
      enum: [...USER_ROLES, "superadmin", "customer"],
      default: "user",
      index: true,
    },
    /** active | disabled — disabled users cannot sign in or use the platform. */
    accountStatus: {
      type: String,
      enum: ["active", "disabled"],
      default: "active",
      index: true,
    },
    emailVerifiedAt: { type: Date, default: null },
    lastLoginAt: { type: Date, default: null },
    deletedAt: { type: Date, default: null, index: true },
  },
  { timestamps: true },
);

userSchema.index({ email: 1 }, { unique: true });
userSchema.index({ username: 1 }, { unique: true, sparse: true });
userSchema.index({ accountStatus: 1, createdAt: -1 });

export type UserDocument = InferSchemaType<typeof userSchema> & { _id: Schema.Types.ObjectId };

export const UserModel = models.User || model("User", userSchema);
