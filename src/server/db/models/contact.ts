import { Schema, models, model, type InferSchemaType } from "mongoose";

const contactSubmissionSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, lowercase: true, trim: true, maxlength: 180 },
    subject: { type: String, required: true, trim: true, maxlength: 160 },
    message: { type: String, required: true, trim: true, maxlength: 5000 },
    status: {
      type: String,
      enum: ["new", "read", "replied", "archived"],
      default: "new",
      index: true,
    },
    source: { type: String, default: "website", trim: true },
    ipHash: { type: String, default: null },
    userAgent: { type: String, default: null },
    notes: { type: String, default: "" },
    handledBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    handledAt: { type: Date, default: null },
  },
  { timestamps: true },
);

contactSubmissionSchema.index({ createdAt: -1 });
contactSubmissionSchema.index({ email: 1, createdAt: -1 });

export type ContactSubmissionDocument = InferSchemaType<typeof contactSubmissionSchema> & {
  _id: Schema.Types.ObjectId;
};

export const ContactSubmissionModel =
  models.ContactSubmission || model("ContactSubmission", contactSubmissionSchema);
