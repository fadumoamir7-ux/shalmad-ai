import { Schema, models, model } from "mongoose";

const projectSchema = new Schema(
  {
    ownerId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    status: { type: String, enum: ["active", "archived"], default: "active", index: true },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

projectSchema.index({ ownerId: 1, createdAt: -1 });

export const ProjectModel = models.Project || model("Project", projectSchema);
