import "server-only";

import { connectMongo } from "@/server/db/mongoose";
import { AdminActivityModel } from "@/server/db/models/settings";

export async function recordAdminActivity(input: {
  adminId: string;
  action: string;
  targetType?: string;
  targetId?: string;
  meta?: Record<string, unknown>;
}) {
  await connectMongo();
  await AdminActivityModel.create({
    adminId: input.adminId,
    action: input.action,
    targetType: input.targetType,
    targetId: input.targetId,
    meta: input.meta ?? {},
  });
}
